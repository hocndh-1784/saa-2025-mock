/** Texts of the board in the current language, built by the page and passed to the client parts. */

export type BoardListLabels = {
  noKudos: string;
  loadError: string;
};

export type HighlightLabels = BoardListLabels & {
  caption: string;
  title: string;
  hashtagFilter: string;
  departmentFilter: string;
  previousCard: string;
  nextCard: string;
};

export type FeedLabels = BoardListLabels & {
  loadingMore: string;
  loadMoreFailed: string;
  retry: string;
};
