import ky, { isHTTPError } from "ky";

export const api = ky.create({
  prefix: "/api",
  retry: 0,
  hooks: {
    beforeError: [
      ({ error }) => {
        if (isHTTPError(error)) {
          const data = error.data as { error?: string } | undefined;
          if (data?.error) error.message = data.error;
        }
        return error;
      },
    ],
  },
});
