import { SignJWT, importPKCS8 } from "jose";

const GOOGLE_OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPES = ["https://www.googleapis.com/auth/cloud-platform"];

async function getAccessToken(): Promise<string> {
  try {
    const rawKey = process.env.GCP_SA_KEY_JSON;
    if (!rawKey) {
      throw new Error("GCP_SA_KEY_JSON is not defined");
    }

    let keyJson: {
      client_email: string;
      private_key: string;
    };

    try {
      keyJson = JSON.parse(rawKey);
    } catch {
      throw new Error("Failed to parse GCP_SA_KEY_JSON");
    }

    const now = Math.floor(Date.now() / 1000);
    const privateKey = await importPKCS8(keyJson.private_key, "RS256");

    const jwt = await new SignJWT({
      iss: keyJson.client_email,
      scope: SCOPES.join(" "),
      aud: GOOGLE_OAUTH_TOKEN_URL,
      iat: now,
      exp: now + 3600,
    })
      .setProtectedHeader({ alg: "RS256" })
      .sign(privateKey);

    const response = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: jwt,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch access token: ${await response.text()}`);
    }

    const { access_token } = await response.json();
    // console.log("This is access token ==", access_token);
    return access_token;
  } catch (error) {
    console.error("In the token ==>", error);
    throw new Error("Error in Token");
  }
}

export default getAccessToken;
