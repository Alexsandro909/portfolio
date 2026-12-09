export type Walkthrough = { base: string; caption: string; alt: string };

export const VIDEOS: Record<string, Walkthrough> = {
  myrespondent: {
    base: "/media/myrespondent/walkthrough",
    caption: "Real run on the production app · import wait trimmed, 1.25× speed · stops before payment",
    alt: "Screen recording: a Google Form link is imported, MyRespondent detects 4 variables, 28 indicators and 5 hypotheses, then generates 200 responses and shows regression, hypothesis, reliability and validity tables before the Confirm & pay step.",
  },
};
