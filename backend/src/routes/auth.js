import express from 'express';
import jwt from 'jsonwebtoken';
import passport from '../config/passport.js';
import { verifyAppJwt } from '../middleware/validateToken.js';

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'dev-jwt-secret-change-in-production';
const JWT_EXPIRES_IN = '24h';

/**
 * Generate JWT for authenticated user
 * Contains user info + Google tokens for API access
 */
function generateAppJwt(user) {
  const payload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    picture: user.picture,
    emailVerified: user.emailVerified,
    provider: 'google',
    // Include Google tokens for protected API calls
    tokens: {
      accessToken: user.tokens.accessToken,
      idToken: user.tokens.idToken,
      refreshToken: user.tokens.refreshToken,
      expiresIn: user.tokens.expiresIn,
      scope: user.tokens.scope,
      idTokenClaims: user.tokens.idTokenClaims
    }
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * GET /auth/google
 * 
 * Step 1: Authorization Request
 * Redirects user to Google's authorization endpoint with:
 * - client_id: Your app's ID
 * - redirect_uri: Where Google sends the user back
 * - response_type: 'code' (Authorization Code Flow)
 * - scope: 'openid profile email' (OIDC scopes)
 * - state: CSRF protection (handled by Passport)
 * - access_type: 'offline' for refresh token
 */
router.get('/google', (req, res, next) => {
  console.log('\n=== STARTING OAUTH FLOW ===');
  console.log('Redirecting to Google authorization endpoint...');
  next();
}, passport.authenticate('google', {
  scope: ['openid', 'profile', 'email'],
  accessType: 'offline',
  prompt: 'consent'
}));

/**
 * GET /auth/google/callback
 * 
 * Step 2-5: Authorization Callback & Token Exchange
 * 
 * Google redirects here with:
 * - code: Authorization code
 * - state: CSRF token
 * 
 * Passport then:
 * 1. Validates state parameter
 * 2. Exchanges code for tokens at Google's token endpoint
 * 3. Optionally fetches user profile from UserInfo endpoint
 * 4. Calls our verify callback with tokens and profile
 */
router.get('/google/callback',
  (req, res, next) => {
    console.log('\n=== OAUTH CALLBACK RECEIVED ===');
    console.log('Authorization code:', req.query.code ? 'Present' : 'Missing');
    console.log('State:', req.query.state ? 'Present' : 'Missing');
    next();
  },
  passport.authenticate('google', {
    failureRedirect: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/login?error=oauth_failed`,
    session: false  // JWT-based, no session needed
  }),
  (req, res) => {
    console.log('\n=== OAUTH SUCCESS ===');
    console.log('User authenticated:', req.user.email);
    
    // Generate JWT containing user info and Google tokens
    const appJwt = generateAppJwt(req.user);
    console.log('JWT generated for user');
    
    // Set JWT as httpOnly cookie (more secure than localStorage)
    res.cookie('auth_token', appJwt, {
      httpOnly: true,           // JavaScript cannot access
      secure: process.env.NODE_ENV === 'production',  // HTTPS only in prod
      sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
      maxAge: 24 * 60 * 60 * 1000  // 24 hours
    });
    
    // Redirect to frontend dashboard
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/dashboard`);
  }
);

/**
 * GET /auth/status
 * 
 * Check if user is authenticated via JWT
 * Requires: Authorization: Bearer <app_jwt>
 */
router.get('/status', verifyAppJwt, (req, res) => {
  res.json({
    authenticated: true,
    user: {
      id: req.user.sub,
      email: req.user.email,
      name: req.user.name,
      picture: req.user.picture,
      emailVerified: req.user.emailVerified
    }
  });
});

/**
 * GET /auth/tokens
 * 
 * Educational endpoint to display token information
 * Shows both Access Token and ID Token with decoded claims
 * 
 * ⚠️ WARNING: Never expose raw tokens in production!
 * This is purely for educational/demo purposes.
 */
router.get('/tokens', verifyAppJwt, (req, res) => {
  const { tokens } = req.user;
  
  if (!tokens) {
    return res.status(404).json({ error: 'Token information not available' });
  }

  // Mask tokens for display (show first/last few chars)
  const maskToken = (token) => {
    if (!token) return null;
    if (token.length <= 20) return token;
    return `${token.substring(0, 20)}...${token.substring(token.length - 10)}`;
  };

  res.json({
    accessToken: {
      // Access Token is opaque - used for Google API calls
      preview: maskToken(tokens.accessToken),
      full: tokens.accessToken, // For educational display
      purpose: 'Used to access Google APIs on behalf of the user',
      expiresIn: tokens.expiresIn,
      tokenType: tokens.tokenType
    },
    idToken: {
      // ID Token is a JWT - contains user identity claims
      preview: maskToken(tokens.idToken),
      full: tokens.idToken, // For educational display
      purpose: 'JWT containing user identity claims (OIDC)',
      claims: tokens.idTokenClaims,
      // Explain each standard claim
      claimsExplained: {
        iss: 'Issuer - Who issued the token (Google)',
        sub: 'Subject - Unique user identifier',
        aud: 'Audience - Who the token is intended for (your app)',
        exp: 'Expiration - When the token expires (Unix timestamp)',
        iat: 'Issued At - When the token was issued (Unix timestamp)',
        email: 'User email address',
        email_verified: 'Whether email is verified',
        name: 'User full name',
        picture: 'User profile picture URL',
        given_name: 'User first name',
        family_name: 'User last name'
      }
    },
    refreshToken: {
      present: !!tokens.refreshToken,
      purpose: 'Used to obtain new access tokens without user interaction'
    },
    scope: tokens.scope
  });
});

/**
 * POST /auth/logout
 * 
 * Clear the httpOnly cookie to logout
 */
router.post('/logout', (req, res) => {
  // Clear the auth cookie
  res.clearCookie('auth_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax'
  });
  
  res.json({ 
    success: true, 
    message: 'Logged out successfully' 
  });
});

export default router;
