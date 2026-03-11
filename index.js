const express = require('express');
const puppeteer = require('puppeteer');
const Tesseract = require('tesseract.js');
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/sorgula', async (req, res) => {
    const takipNo = req.query.no;
    if (!takipNo) return res.json({ basari: false, mesaj: "Takip no yok" });

    const browser = await puppeteer.launch({
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    try {
        await page.goto('https://www.araskargo.com.tr/tuzel/kargo-takip');
        await page.type('#takipNoInput', takipNo);

        // CAPTCHA Resmini Yakala
        const captchaImg = await page.$('#captchaImage');
        const buffer = await captchaImg.screenshot();

        // AI ile Oku
        const { data: { text } } = await Tesseract.recognize(buffer, 'eng');
        const captchaKod = text.replace(/\s/g, '');

        await page.type('#captchaInput', captchaKod);
        await page.click('#sorgulaBtn');

        // Sonucu Bekle ve Al
        await page.waitForSelector('.kargo-durum-metni', { timeout: 5000 });
        const durum = await page.$eval('.kargo-durum-metni', el => el.innerText);

        await browser.close();
        res.json({ basari: true, durum: durum });
    } catch (e) {
        await browser.close();
        res.json({ basari: false, mesaj: "Sistem şu an meşgul, lütfen tekrar deneyin." });
    }
});

app.listen(PORT, () => console.log(`Bot ${PORT} portunda aktif!`));