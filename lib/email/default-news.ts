import type { NewsStory } from "@/lib/db/types";

/** Placeholder headlines until a news ingest is wired up. */
export function defaultNewsStories(tradeDate: string): NewsStory[] {
  return [
    {
      id: "n1",
      trade_date: tradeDate,
      sort_rank: 1,
      headline: "Fed officials signal patience as inflation prints cool for a second month",
      brief:
        "Several voters said policy can stay restrictive while the labor market loosens only gradually. Futures imply one cut before year-end.",
      source: "Wire",
    },
    {
      id: "n2",
      trade_date: tradeDate,
      sort_rank: 2,
      headline: "White House weighs new tariffs on select industrial imports",
      brief:
        "Advisers are drafting a narrow list aimed at steel and machinery; equities in affected names sold off in the final hour.",
      source: "Politics",
    },
    {
      id: "n3",
      trade_date: tradeDate,
      sort_rank: 3,
      headline: "Major banks pass annual stress tests with room to lift buybacks",
      brief:
        "Capital ratios held well above floors under a severe recession scenario. Dividend hikes are expected in next week's announcements.",
      source: "Financials",
    },
    {
      id: "n4",
      trade_date: tradeDate,
      sort_rank: 4,
      headline: "OPEC+ delegates discuss extending output cuts through September",
      brief:
        "Compliance has improved but spare capacity remains concentrated in two members. Brent slipped after the report crossed the tape.",
      source: "Energy",
    },
    {
      id: "n5",
      trade_date: tradeDate,
      sort_rank: 5,
      headline: "AI chip supply chain faces fresh export-review delays",
      brief:
        "Shipments to certain data-center customers may slip one to two quarters. Server OEM shares led tech lower into the close.",
      source: "Tech",
    },
  ];
}
