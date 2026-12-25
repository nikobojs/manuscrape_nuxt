import { captureException } from "@sentry/node";
import { removeExpiredProjectInviteLinks } from "~~/server/utils/projectInviteLinks";

export default defineTask({
  meta: {
    name: "invite-links:cleanup",
    description: "Remove expired project invite links",
  },
  run: async () => {
    try {
      const deleted = await removeExpiredProjectInviteLinks();

      if (deleted.length > 0) {
        console.debug("deleted", deleted.length, "expired invite links");
      }
    } catch (e: any) {
      console.error(e);
      captureException(e);
    }

    return { result: "Success" };
  },
});
