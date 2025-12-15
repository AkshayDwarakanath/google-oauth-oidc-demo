import express from 'express';
import { validateToken } from '../middleware/validateToken.js';

const router = express.Router();

/**
 * GET /api/profile
 * 
 * Protected endpoint - requires valid Google access token
 * Demonstrates token-based API authentication
 * 
 * Usage: 
 *   curl -H "Authorization: Bearer <access_token>" http://localhost:3001/api/profile
 */
router.get('/profile', validateToken, (req, res) => {
  res.json({
    message: 'Token validated successfully!',
    tokenInfo: {
      email: req.tokenInfo.email,
      emailVerified: req.tokenInfo.email_verified === 'true',
      scope: req.tokenInfo.scope,
      expiresIn: req.tokenInfo.expires_in,
      audience: req.tokenInfo.aud
    }
  });
});

/**
 * GET /api/data
 * 
 * Example protected data endpoint
 * Returns mock data after token validation
 */
router.get('/data', validateToken, (req, res) => {
  res.json({
    message: 'Here is your protected data!',
    user: req.userEmail,
    data: {
      items: [
        { id: 1, name: 'Item 1', value: 100 },
        { id: 2, name: 'Item 2', value: 200 },
        { id: 3, name: 'Item 3', value: 300 }
      ],
      timestamp: new Date().toISOString()
    }
  });
});

export default router;
