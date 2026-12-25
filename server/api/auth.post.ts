import { compare } from "bcryptjs";
import { SignInRequestSchema } from "#shared/schemas/SignInRequest";

const LOGIN_LOCKOUT = { limit: 10, windowMs: 15 * 60_000 };

export default safeResponseHandler(async (event) => {
  // read body and initiate parsed body
  const body = await readBody(event);
  let parsed: SignInBody | undefined;
  // validate with yup and save to variable 'parsed'
  try {
    parsed = await SignInRequestSchema.validate(body);
  } catch (e: any) {
    const msg = e?.message || "Missing required body parameters";
    return await delayedError(event, 400, msg, true);
  }

  // lock the account (not the ip) after too many failed attempts
  if (isRateLimited("login-retry", parsed.email, LOGIN_LOCKOUT)) {
    return await delayedError(
      event,
      429,
      "Too many failed attempts, please try again later",
    );
  }

  // fetch user from db with email from request body
  const user = await getUserByEmail(parsed.email, {
    id: true,
    email: true,
    name: true,
    password: true,
    createdAt: true,
    samlNameId: true,
    samlOrganizationName: true,
    authSource: true,
  });
  // handle if user does not exist
  if (!user) {
    incrementRateLimit("login-retry", parsed.email, LOGIN_LOCKOUT);
    return await delayedError(event, 403, `User does not exist`);
  }
  if (!user.password || user.authSource === "SAML") {
    incrementRateLimit("login-retry", parsed.email, LOGIN_LOCKOUT);
    return await delayedError(event, 403, "User is a SAML user");
  }
  // handle if password mismatch
  const passwordOk = await compare(parsed.password, user.password);
  if (!passwordOk) {
    incrementRateLimit("login-retry", parsed.email, LOGIN_LOCKOUT);
    return await delayedError(event, 403, "Wrong password");
  }

  clearRateLimit("login-retry", parsed.email);

  // create session and get token for tests
  const authResult = await authorize(event, user, null);

  // return delayed success response with token for test compatibility
  const res = await delayedResponse(event, {
    success: true,
    token: authResult.token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
  });
  return res;
});
