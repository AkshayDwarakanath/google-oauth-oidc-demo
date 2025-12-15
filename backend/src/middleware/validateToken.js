import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-jwt-secret-change-in-production';

/**
 * Middleware to validate tokens
 * 
 * Two types of validation:
 * 1. App JWT - Our own JWT issued after OAuth (verifyAppJwt)
 * 2. Google Access Token - Direct Google token validation (validateToken)
 */

/**
 * Verifies our app's JWT (issued after successful OAuth)
 * Reads from httpOnly cookie (primary) or Authorization header (fallback)
 */
export async function verifyAppJwt(req, res, next) {
  // Try cookie first (httpOnly, more secure)
  let token = req.cookies?.auth_token;
  
  // Fallback to Authorization header (for API clients)
  if (!token) {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }
  }
  
  if (!token) {
    return res.status(401).json({
      error: 'Not authenticated',
      hint: 'Please login first'
    });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;  // Attach decoded JWT payload to request
    console.log(`[JWT Validation] Valid JWT for: ${decoded.email}`);
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token expired',
        hint: 'Please login again'
      });
    }
    console.error('[JWT Validation] Failed:', error.message);
    return res.status(401).json({
      error: 'Invalid token',
      details: error.message
    });
  }
}

/**
 * Validates a Google access token by calling Google's tokeninfo endpoint
 * @param {string} accessToken - The access token to validate
 * @returns {Promise<object>} - Token info from Google
 */
async function verifyGoogleToken(accessToken) {
  const response = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?access_token=${accessToken}`
  );
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error_description || 'Invalid token');
  }
  
  return response.json();
}

/**
 * Express middleware to validate Bearer token
 * Extracts token from Authorization header, validates with Google,
 * and attaches token info to request.
 */
export async function validateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Missing or invalid Authorization header',
      hint: 'Use format: Authorization: Bearer <access_token>'
    });
  }
  
  const token = authHeader.split(' ')[1];
  
  try {
    const tokenInfo = await verifyGoogleToken(token);
    
    // Optionally verify the token was issued for your app
    if (process.env.GOOGLE_CLIENT_ID && tokenInfo.aud !== process.env.GOOGLE_CLIENT_ID) {
      return res.status(401).json({
        error: 'Token was not issued for this application'
      });
    }
    
    // Attach token info to request for downstream use
    req.tokenInfo = tokenInfo;
    req.userEmail = tokenInfo.email;
    
    console.log(`[Token Validation] Valid token for: ${tokenInfo.email}`);
    next();
  } catch (error) {
    console.error('[Token Validation] Failed:', error.message);
    return res.status(401).json({
      error: 'Invalid or expired token',
      details: error.message
    });
  }
}

export default validateToken;
