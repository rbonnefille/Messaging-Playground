
import express from 'express';
const router = express.Router();

router.get('/200', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

router.get('/500', (req, res) => {
    res.status(500).json({ status: 'error' });
});

router.get('', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

router.get('/404', (req, res) => {
    res.status(404).json({ status: 'not found' });
});

router.get('/400', (req, res) => {
    res.status(400).json({ status: 'bad request' });
});

router.get('/401', (req, res) => {
    res.status(401).json({ status: 'unauthorized' });
});

router.get('/403', (req, res) => {
    res.status(403).json({ status: 'forbidden' });
});

router.get('/429', (req, res) => {
    res.status(429).json({ status: 'too many requests' });
});

export default router;