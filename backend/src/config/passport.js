import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Google OAuth 2.0 Strategy with OpenID Connect
 * 
 * OAuth 2.0 Flow:
 * 1. User clicks "Login with Google"
 * 2. Backend redirects to Google's authorization endpoint
 * 3. User authenticates and grants consent
 * 4. Google redirects back with authorization code
 * 5. Backend exchanges code for tokens (access_token, id_token, refresh_token)
 * 6. Backend uses tokens to get user profile
 * 
 * OIDC adds:
 * - id_token (JWT) containing user identity claims
 * - Standard scopes: openid, profile, email
 * - UserInfo endpoint for additional claims
 */
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3001/auth/google/callback',
  scope: ['openid', 'profile', 'email'],
  accessType: 'offline', // Request refresh token
  prompt: 'consent'      // Always show consent screen (for demo)
}, (accessToken, refreshToken, params, profile, done) => {
  /**
   * This callback is called after successful token exchange.
   * 
   * The params object contains the raw token response including:
   * - access_token: For accessing Google APIs
   * - id_token: JWT containing user identity claims (OIDC)
   * - expires_in: Token expiration time
   * - token_type: Usually "Bearer"
   * - scope: Granted scopes
   */
  
  console.log('\n=== OAUTH CALLBACK ===');
  console.log('Access Token:', accessToken?.substring(0, 50) + '...');
  console.log('ID Token:', params.id_token ? params.id_token.substring(0, 50) + '...' : 'Not present');
  console.log('Refresh Token:', refreshToken ? 'Present' : 'Not present');
  console.log('Token Expires In:', params.expires_in, 'seconds');
  console.log('Profile ID:', profile.id);
  console.log('Email:', profile.emails?.[0]?.value);
  
  // Decode ID Token to show claims (for educational purposes)
  // In production, you should verify the signature!
  const idTokenParts = params.id_token?.split('.');
  let idTokenClaims = null;
  if (idTokenParts && idTokenParts.length === 3) {
    try {
      idTokenClaims = JSON.parse(Buffer.from(idTokenParts[1], 'base64').toString());
      console.log('\n=== ID TOKEN CLAIMS ===');
      console.log(JSON.stringify(idTokenClaims, null, 2));
    } catch (e) {
      console.error('Failed to decode ID token:', e);
    }
  }
  
  const user = {
    id: profile.id,
    email: profile.emails?.[0]?.value,
    emailVerified: profile.emails?.[0]?.verified,
    name: profile.displayName,
    givenName: profile.name?.givenName,
    familyName: profile.name?.familyName,
    picture: profile.photos?.[0]?.value,
    provider: 'google',
    // Store tokens (in production, encrypt these)
    tokens: {
      accessToken,
      idToken: params.id_token,
      refreshToken,
      expiresIn: params.expires_in,
      tokenType: params.token_type,
      scope: params.scope,
      idTokenClaims
    }
  };
  
  return done(null, user);
}));

// No serialize/deserialize needed for JWT-based auth
// User data is encoded in the JWT, not stored in session

export default passport;
