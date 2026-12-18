import { Router } from 'express';

const router = Router();

router.get('/', (req, res) => {
  res.render('home', {
    title: 'Home — Travel Planner (Variant 6)',
  });
});

router.get('/about', (req, res) => {
  res.render('about', {
    title: 'About — Travel Planner (Variant 6)',
  });
});

export default router;
