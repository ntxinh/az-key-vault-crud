import ky, { isHTTPError } from "ky";

export const api = ky.create({
  prefix: "/api",
  retry: 0,
  hooks: {
    beforeError: [
      async ({ error }) => {
        if (isHTTPError(error)) {
          try {
            const body = (await error.response.clone().json()) as { error?: string };
            if (body?.error) error.message = body.error;
          } catch {
            /* keep default message */
          }
        }
        return error;
      },
    ],
  },
});
