export type SecretSummary = {
  name: string;
  enabled: boolean;
  createdOn: string | null;
  updatedOn: string | null;
  expiresOn: string | null;
  notBefore: string | null;
  contentType: string | null;
  tags: Record<string, string>;
  version: string | null;
};

export type DeletedSecretSummary = {
  name: string;
  deletedOn: string | null;
  scheduledPurgeDate: string | null;
  recoveryId: string | null;
};
