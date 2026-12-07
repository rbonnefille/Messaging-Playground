
import express from 'express';
const router = express.Router();

router.get('/200', (_, res) => {
    res.status(200).json({ status: 'ok' });
});

router.get('/500', (_, res) => {
    res.status(500).json({ status: 'error' });
});

router.get('', (_, res) => {
    res.status(200).json({ status: 'ok' });
});

router.get('/404', (_, res) => {
    res.status(404).json({ status: 'not found' });
});

router.get('/400', (_, res) => {
    res.status(400).json({ status: 'bad _uest' });
});

router.get('/401', (_, res) => {
    res.status(401).json({ status: 'unauthorized' });
});

router.get('/403', (_, res) => {
    res.status(403).json({ status: 'forbidden' });
});

router.get('/429', (_, res) => {
    res.status(429).json({ status: 'too many _uests' });
});

export default router;