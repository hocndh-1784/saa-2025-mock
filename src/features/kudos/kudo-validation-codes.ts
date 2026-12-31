export const kudoValidationCodes = [
  "recipient_required",
  "unknown_recipient",
  "cannot_send_to_self",
  "body_required",
  "body_too_long",
  "body_not_allowed",
  "title_too_long",
  "nickname_too_long",
  "hashtag_required",
  "too_many_hashtags",
  "unknown_hashtag",
  "too_many_images",
  "anonymous_images_not_supported",
  "image_path_not_owned",
  "image_type_not_allowed",
  "image_too_large",
  "image_empty",
] as const;

export type KudoValidationCode = (typeof kudoValidationCodes)[number];
