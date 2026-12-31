export type KudoPerson = {
  id: string;
  name: string;
  avatarUrl: string;
  departmentCode: string;
  starLevel: number;
};

// `sender` is null for every anonymous kudos (provisional, D-112 and D-121).
// `imagePaths` is in position order and empty for an anonymous kudos.
export type KudoCard = {
  id: string;
  status: "published" | "hidden";
  title: string | null;
  bodyText: string;
  bodyJson: unknown;
  createdAt: string;
  isAnonymous: boolean;
  anonymousNickname: string | null;
  sender: KudoPerson | null;
  receiver: KudoPerson;
  hashtagIds: number[];
  imagePaths: string[];
  heartCount: number;
  heartedByViewer: boolean;
  canHeart: boolean;
};
