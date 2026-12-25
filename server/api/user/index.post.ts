import { SignUpRequestSchema } from "#shared/schemas/SignUpRequest";

export default safeResponseHandler(async (event) => {
  const config = useRuntimeConfig();

  // read body and initiate parsed body
  const body = await readBody(event);
  let parsed: SignUpBody | undefined;

  // validate with yup and save to variable 'parsed'
  try {
    parsed = await SignUpRequestSchema.validate(body);
  } catch (e: any) {
    const msg = e?.message || "Missing required body parameters";
    return await delayedError(event, 400, msg, true);
  }

  // ensure the request solved a captcha challenge
  const captcha = await verifyCaptcha(parsed.captcha);
  if (captcha.error || !captcha.verification?.verified) {
    return await delayedError(event, 400, "Captcha verification failed", true);
  }

  // ensure user isn't already created
  const existingUser = await getUserByEmail(parsed.email, { id: true });
  if (existingUser) {
    return await delayedError(event, 409, "User already exists");
  }

  // validate email
  if (!isValidEmail(parsed.email)) {
    return await delayedError(event, 400, "Invalid email");
  }

  // validate password
  const { valid, reason } = passwordStrongEnough(parsed.password);
  if (!valid) {
    return await delayedError(event, 400, reason);
  }

  // create user
  const user = await createUser(
    parsed.email,
    parsed.password,
    parsed.name || "Anonymous",
    config.saltRounds,
  );

  // authorize user (creates session and gets token for tests)
  const authResult = await authorize(event, user, null);

  // return delayed response with token for test compatibility
  setResponseStatus(event, 201);
  const res = await delayedResponse(event, { 
    id: user.id, 
    success: true,
    token: authResult.token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    }
  });
  return res;
});
