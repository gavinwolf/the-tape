import {
  Body,
  Container,
  Head,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";
import { num, pct, bp, direction, dateline, issueNumber } from "@/lib/utils/format";
import { bySection, type IssueData } from "@/lib/email/load-issue";
import { fonts, theme } from "@/lib/theme";

/**
 * The Tape — daily issue template.
 *
 * Designed to render correctly in:
 *   - Gmail web/mobile
 *   - Apple Mail / iOS Mail
 *   - Outlook (the new one and 2019+)
 *   - The /issue/[date] web permalink
 *
 * Email-safe constraints:
 *   - Tables for layout (not flex/grid)
 *   - All styles inline via React Email's `style` props
 *   - No JS, no @import beyond <link> in <Head>
 *   - Times New Roman (system serif) throughout
 */

const COLORS = {
  ink: theme.ink,
  paper: theme.paper,
  rule: theme.rule,
  muted: theme.muted,
  red: theme.red,
  green: theme.green,
  dot: theme.dot,
};

const FONTS = {
  display: fonts.serif,
  body: fonts.serif,
};

interface Props {
  data: IssueData;
}

// ── Small primitives ─────────────────────────────────────────

function ColorPct({ value, suffix = "" }: { value: number | null | undefined; suffix?: string }) {
  const dir = direction(value);
  const color = dir === "up" ? COLORS.green : dir === "dn" ? COLORS.red : COLORS.ink;
  return (
    <span style={{ color, fontVariantNumeric: "tabular-nums" }}>
      {pct(value)}
      {suffix}
    </span>
  );
}

function ColorBp({ value }: { value: number | null | undefined }) {
  const dir = direction(value);
  const color = dir === "up" ? COLORS.green : dir === "dn" ? COLORS.red : COLORS.ink;
  return <span style={{ color, fontVariantNumeric: "tabular-nums" }}>{bp(value)}</span>;
}

function SectionHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <table width="100%" cellPadding={0} cellSpacing={0} style={{ borderCollapse: "collapse" }}>
      <tbody>
        <tr>
          <td style={{ borderBottom: `2px solid ${COLORS.ink}`, paddingBottom: 4 }}>
            <table width="100%" cellPadding={0} cellSpacing={0}>
              <tbody>
                <tr>
                  <td
                    style={{
                      fontFamily: FONTS.display,
                      fontSize: 22,
                      fontWeight: 700,
                      letterSpacing: "0.01em",
                      textTransform: "uppercase",
                    }}
                  >
                    {title}
                  </td>
                  {sub && (
                    <td
                      style={{
                        textAlign: "right",
                        fontSize: 10,
                        color: COLORS.muted,
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                      }}
                    >
                      {sub}
                    </td>
                  )}
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function ScrollTable({ children }: { children: React.ReactNode }) {
  return (
    <Section className="tape-table-scroll">
      <table
        className="tape-data-table"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{ marginTop: 8 }}
      >
        {children}
      </table>
    </Section>
  );
}

function Ornament() {
  return (
    <div
      style={{
        textAlign: "center",
        fontFamily: FONTS.display,
        fontSize: 14,
        color: COLORS.muted,
        margin: "8px 0",
        letterSpacing: "0.5em",
      }}
    >
      · · ·
    </div>
  );
}

const thStyle: React.CSSProperties = {
  textAlign: "right",
  fontWeight: 500,
  fontSize: 10,
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  color: COLORS.muted,
  padding: "4px 8px 4px 0",
  borderBottom: `1px solid ${COLORS.ink}`,
};
const thFirst: React.CSSProperties = { ...thStyle, textAlign: "left", paddingLeft: 0 };

const tdStyle: React.CSSProperties = {
  textAlign: "right",
  padding: "3px 8px 3px 0",
  borderBottom: `1px dotted ${COLORS.dot}`,
  fontSize: 12,
  fontVariantNumeric: "tabular-nums",
};
const tdFirst: React.CSSProperties = {
  ...tdStyle,
  textAlign: "left",
  paddingLeft: 0,
  fontWeight: 500,
};

/** Applied when issue HTML is viewed on the web (preview / permalink). */
const ISSUE_WEB_CSS = `
.tape-table-scroll { display: block; width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
.tape-index-scroll { display: block; width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; margin-bottom: 24px; }
.tape-index-strip { min-width: 520px; }
.tape-data-table { min-width: 280px; }
@media only screen and (max-width: 520px) {
  .tape-container { padding: 20px 14px 40px !important; }
  .tape-masthead { font-size: 34px !important; }
  .tape-lead { font-size: 20px !important; line-height: 1.25 !important; }
  .tape-index-strip td { padding: 8px 4px !important; }
  .tape-idx-label { font-size: 8px !important; }
  .tape-idx-val { font-size: 13px !important; }
}
`;

// ── The template ─────────────────────────────────────────────

export function TapeIssue({ data }: Props) {
  const { issue, prices } = data;
  const indices = bySection(data, "equity_index", "us");
  const sectors = bySection(data, "sector", "spx");
  const treasuryCurve = bySection(data, "treasury", "curve");
  const fxMajor = bySection(data, "fx", "major");
  const fxEm = bySection(data, "fx", "em");
  const commodities = bySection(data, "commodity");
  const crypto = bySection(data, "crypto", "major");

  const preview =
    issue.lead_headline ?? `The Tape · close of ${dateline(issue.trade_date)}`;

  return (
    <Html>
      <Head>
        <style dangerouslySetInnerHTML={{ __html: ISSUE_WEB_CSS }} />
      </Head>
      <Preview>{preview}</Preview>

      <Body
        style={{
          backgroundColor: COLORS.paper,
          color: COLORS.ink,
          fontFamily: FONTS.body,
          fontSize: 13,
          lineHeight: 1.4,
          margin: 0,
          padding: 0,
        }}
      >
        <Container
          className="tape-container"
          style={{
            maxWidth: 720,
            margin: "0 auto",
            padding: "32px 24px 60px",
            backgroundColor: COLORS.paper,
          }}
        >
          {/* MASTHEAD */}
          <Section
            style={{
              borderTop: `4px double ${COLORS.ink}`,
              borderBottom: `4px double ${COLORS.ink}`,
              padding: "18px 0 14px",
              textAlign: "center",
              marginBottom: 24,
            }}
          >
            <Text
              className="tape-masthead"
              style={{
                fontFamily: FONTS.display,
                fontSize: 48,
                fontWeight: 700,
                lineHeight: 1,
                margin: "0 0 6px 0",
              }}
            >
              The Tape
            </Text>
            <Text
              style={{
                fontFamily: FONTS.display,
                fontStyle: "italic",
                fontSize: 13,
                color: COLORS.muted,
                margin: 0,
              }}
            >
              A daily ledger of the world&apos;s prices &amp; what moved them
            </Text>
            <Text
              style={{
                fontSize: 10,
                letterSpacing: "0.25em",
                textTransform: "uppercase",
                marginTop: 10,
                paddingTop: 8,
                borderTop: `1px solid ${COLORS.ink}`,
                display: "inline-block",
                paddingLeft: 20,
                paddingRight: 20,
              }}
            >
              No. {issueNumber(issue.trade_date)} · For the close of {dateline(issue.trade_date)}
            </Text>
          </Section>

          {/* INDEX STRIP */}
          <Section className="tape-index-scroll">
          <table
            className="tape-index-strip"
            width="100%"
            cellPadding={0}
            cellSpacing={0}
            style={{
              borderTop: `1px solid ${COLORS.ink}`,
              borderBottom: `1px solid ${COLORS.ink}`,
            }}
          >
            <tbody>
              <tr>
                {["SPX", "IXIC", "DJI", "RUT", "DGS10", "VIX"].map((sym, i) => {
                  const p = prices.get(sym);
                  const inst = data.instruments.get(sym);
                  if (!p || !inst) return <td key={sym} />;
                  const isYield = inst.asset_class === "treasury";
                  return (
                    <td
                      key={sym}
                      style={{
                        textAlign: "center",
                        padding: "10px 6px",
                        borderRight:
                          i < 5 ? `1px dotted ${theme.dotRule}` : "none",
                      }}
                    >
                      <div
                        className="tape-idx-label"
                        style={{
                          fontSize: 9,
                          textTransform: "uppercase",
                          letterSpacing: "0.1em",
                          color: COLORS.muted,
                          marginBottom: 4,
                        }}
                      >
                        {inst.display_name}
                      </div>
                      <div
                        className="tape-idx-val"
                        style={{
                          fontFamily: FONTS.display,
                          fontSize: 16,
                          fontWeight: 700,
                          lineHeight: 1,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {isYield ? `${num(p.close, 2)}%` : num(p.close, 2)}
                      </div>
                      <div style={{ fontSize: 10, marginTop: 4 }}>
                        {isYield ? <ColorBp value={p.change_pct} /> : <ColorPct value={p.change_pct} />}
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
          </Section>

          {/* LEAD */}
          {issue.lead_headline && (
            <Section
              style={{
                textAlign: "center",
                margin: "24px 0",
                padding: "16px 0",
                borderTop: `1px solid ${COLORS.ink}`,
                borderBottom: `1px solid ${COLORS.ink}`,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  letterSpacing: "0.25em",
                  textTransform: "uppercase",
                  color: COLORS.muted,
                  marginBottom: 8,
                  margin: "0 0 8px 0",
                }}
              >
                {issue.lead_kicker ?? "— The Close —"}
              </Text>
              <Text
                className="tape-lead"
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 26,
                  fontWeight: 700,
                  lineHeight: 1.15,
                  margin: 0,
                }}
              >
                {issue.lead_headline}
              </Text>
              {issue.lead_deck && (
                <Text
                  style={{
                    fontFamily: FONTS.display,
                    fontStyle: "italic",
                    fontSize: 14,
                    color: COLORS.muted,
                    marginTop: 8,
                    margin: "8px 0 0 0",
                  }}
                >
                  {issue.lead_deck}
                </Text>
              )}
            </Section>
          )}

          {/* US EQUITIES */}
          <Section style={{ marginBottom: 32 }}>
            <SectionHead title="U.S. Equities" sub="Close · NYSE / Nasdaq" />
            <ScrollTable>
              <thead>
                <tr>
                  <th style={thFirst}>Index</th>
                  <th style={thStyle}>Last</th>
                  <th style={thStyle}>Chg</th>
                  <th style={thStyle}>%</th>
                  <th style={thStyle}>YTD</th>
                </tr>
              </thead>
              <tbody>
                {indices.map(({ instrument, price }) => (
                  <tr key={instrument.symbol}>
                    <td style={tdFirst}>{instrument.display_name}</td>
                    <td style={tdStyle}>{num(price?.close, 2)}</td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_abs} />
                    </td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_pct} />
                    </td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_pct_ytd} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </ScrollTable>

            <Ornament />

            <SectionHead title="Sectors" sub="S&P 500" />
            <ScrollTable>
              <thead>
                <tr>
                  <th style={thFirst}>Sector</th>
                  <th style={thStyle}>Day</th>
                  <th style={thStyle}>Week</th>
                  <th style={thStyle}>YTD</th>
                </tr>
              </thead>
              <tbody>
                {sectors.map(({ instrument, price }) => (
                  <tr key={instrument.symbol}>
                    <td style={tdFirst}>{instrument.display_name}</td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_pct} />
                    </td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_pct_5d} />
                    </td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_pct_ytd} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </ScrollTable>
          </Section>

          {/* RATES */}
          <Section style={{ marginBottom: 32 }}>
            <SectionHead title="Rates &amp; Credit" sub="Treasuries · Curve" />
            <ScrollTable>
              <thead>
                <tr>
                  <th style={thFirst}>Tenor</th>
                  <th style={thStyle}>Yield</th>
                  <th style={thStyle}>1D bp</th>
                  <th style={thStyle}>1W bp</th>
                  <th style={thStyle}>YTD bp</th>
                </tr>
              </thead>
              <tbody>
                {treasuryCurve.map(({ instrument, price }) => (
                  <tr key={instrument.symbol}>
                    <td style={tdFirst}>{instrument.display_name}</td>
                    <td style={tdStyle}>{num(price?.close, 2)}</td>
                    <td style={tdStyle}>
                      <ColorBp value={price?.change_pct} />
                    </td>
                    <td style={tdStyle}>
                      <ColorBp value={price?.change_pct_5d} />
                    </td>
                    <td style={tdStyle}>
                      <ColorBp value={price?.change_pct_ytd} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </ScrollTable>
          </Section>

          {/* FX & COMMODITIES */}
          <Section style={{ marginBottom: 32 }}>
            <SectionHead title="Currencies &amp; Commodities" sub="Spot" />
            <ScrollTable>
              <thead>
                <tr>
                  <th style={thFirst}>FX</th>
                  <th style={thStyle}>Last</th>
                  <th style={thStyle}>%</th>
                  <th style={thStyle}>YTD</th>
                </tr>
              </thead>
              <tbody>
                {[...fxMajor, ...fxEm].map(({ instrument, price }) => (
                  <tr key={instrument.symbol}>
                    <td style={tdFirst}>{instrument.display_name}</td>
                    <td style={tdStyle}>{num(price?.close, 4)}</td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_pct} />
                    </td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_pct_ytd} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </ScrollTable>

            <Ornament />

            <ScrollTable>
              <thead>
                <tr>
                  <th style={thFirst}>Commodity</th>
                  <th style={thStyle}>Last</th>
                  <th style={thStyle}>%</th>
                  <th style={thStyle}>YTD</th>
                </tr>
              </thead>
              <tbody>
                {commodities.map(({ instrument, price }) => (
                  <tr key={instrument.symbol}>
                    <td style={tdFirst}>{instrument.display_name}</td>
                    <td style={tdStyle}>{num(price?.close, 2)}</td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_pct} />
                    </td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_pct_ytd} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </ScrollTable>
          </Section>

          {/* CRYPTO */}
          <Section style={{ marginBottom: 32 }}>
            <SectionHead title="Digital Assets" sub="24h close · UTC" />
            <ScrollTable>
              <thead>
                <tr>
                  <th style={thFirst}>Asset</th>
                  <th style={thStyle}>Last</th>
                  <th style={thStyle}>24h %</th>
                  <th style={thStyle}>YTD</th>
                </tr>
              </thead>
              <tbody>
                {crypto.map(({ instrument, price }) => (
                  <tr key={instrument.symbol}>
                    <td style={tdFirst}>{instrument.display_name}</td>
                    <td style={tdStyle}>
                      ${num(price?.close, price && price.close > 100 ? 0 : 2)}
                    </td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_pct} />
                    </td>
                    <td style={tdStyle}>
                      <ColorPct value={price?.change_pct_ytd} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </ScrollTable>
          </Section>

          {/* EARNINGS */}
          {data.earnings.length > 0 && (
                <Section style={{ marginBottom: 32 }}>
                  <SectionHead title="Earnings" sub="After the bell" />
                  <ScrollTable>
                    <thead>
                      <tr>
                        <th style={thFirst}>Co.</th>
                        <th style={thStyle}>EPS A</th>
                        <th style={thStyle}>EPS E</th>
                        <th style={thStyle}>Rev</th>
                        <th style={thStyle}>AH</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.earnings.map((e) => (
                        <tr key={e.id}>
                          <td style={{ ...tdFirst, fontWeight: 700 }}>{e.symbol}</td>
                          <td style={tdStyle}>{num(e.eps_actual, 2)}</td>
                          <td style={tdStyle}>{num(e.eps_estimate, 2)}</td>
                          <td style={tdStyle}>
                            {e.revenue_actual ? `${(e.revenue_actual / 1e9).toFixed(1)}B` : "—"}
                          </td>
                          <td style={tdStyle}>
                            <ColorPct value={e.after_hours_pct} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </ScrollTable>
                </Section>
              )}

              {/* UNUSUAL OPTIONS */}
              {data.unusualOptions.length > 0 && (
                <Section style={{ marginBottom: 32 }}>
                  <SectionHead title="Unusual Activity" sub="Options · Vol vs OI" />
                  <ScrollTable>
                    <thead>
                      <tr>
                        <th style={thFirst}>Underlying</th>
                        <th style={thStyle}>Contract</th>
                        <th style={thStyle}>Vol/OI</th>
                        <th style={thStyle}>Prem $M</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.unusualOptions.map((o) => (
                        <tr key={o.id}>
                          <td style={{ ...tdFirst, fontWeight: 700 }}>
                            {o.underlying}{" "}
                            <span
                              style={{
                                fontSize: 9,
                                padding: "1px 5px",
                                border: `1px solid ${COLORS.ink}`,
                                textTransform: "uppercase",
                                marginLeft: 4,
                                backgroundColor:
                                  o.contract_type === "call" ? COLORS.ink : COLORS.paper,
                                color: o.contract_type === "call" ? COLORS.paper : COLORS.ink,
                              }}
                            >
                              {o.contract_type}
                            </span>
                          </td>
                          <td style={tdStyle}>
                            ${num(o.strike, 0)} · {o.expiry.slice(5)}
                          </td>
                          <td style={tdStyle}>{num(o.vol_oi_ratio, 1)}×</td>
                          <td style={tdStyle}>
                            {o.premium_usd ? num(o.premium_usd / 1e6, 1) : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </ScrollTable>
                </Section>
              )}

          {/* TOP NEWS */}
          {data.newsStories.length > 0 && (
            <Section style={{ marginBottom: 32 }}>
              <SectionHead title="Top Stories" sub="Brief" />
              <table
                width="100%"
                cellPadding={0}
                cellSpacing={0}
                style={{ marginTop: 12, borderCollapse: "collapse" }}
              >
                <tbody>
                  {data.newsStories.slice(0, 5).map((story, i) => (
                    <tr key={story.id}>
                      <td
                        style={{
                          verticalAlign: "top",
                          width: 28,
                          paddingTop: i === 0 ? 0 : 14,
                          paddingRight: 10,
                          fontSize: 12,
                          fontWeight: 700,
                          color: COLORS.muted,
                        }}
                      >
                        {i + 1}.
                      </td>
                      <td
                        style={{
                          verticalAlign: "top",
                          paddingTop: i === 0 ? 0 : 14,
                          paddingBottom: i < data.newsStories.length - 1 ? 14 : 0,
                          borderBottom:
                            i < Math.min(data.newsStories.length, 5) - 1
                              ? `1px dotted ${theme.dotRule}`
                              : "none",
                        }}
                      >
                        <Text
                          style={{
                            margin: "0 0 4px 0",
                            fontFamily: FONTS.display,
                            fontSize: 14,
                            fontWeight: 700,
                            lineHeight: 1.35,
                            color: COLORS.ink,
                          }}
                        >
                          {story.headline}
                        </Text>
                        <Text
                          style={{
                            margin: 0,
                            fontSize: 12,
                            lineHeight: 1.5,
                            color: COLORS.muted,
                          }}
                        >
                          {story.brief}
                          {story.source ? (
                            <span style={{ fontStyle: "italic" }}> — {story.source}</span>
                          ) : null}
                        </Text>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
          )}

          {/* FOOTER */}
          <Section
            style={{
              marginTop: 48,
              paddingTop: 16,
              borderTop: `4px double ${COLORS.ink}`,
              textAlign: "center",
              fontSize: 10,
              color: COLORS.muted,
              letterSpacing: "0.05em",
              lineHeight: 1.6,
            }}
          >
            <Text
              style={{
                fontFamily: FONTS.display,
                fontStyle: "italic",
                fontSize: 12,
                color: COLORS.ink,
                margin: "0 0 8px 0",
              }}
            >
              — The Tape —
            </Text>
            <Text style={{ margin: 0, fontSize: 10, color: COLORS.muted }}>
              Compiled at half-past four · Delivered at five o&apos;clock Eastern
              <br />
              Sources: exchange settle, FRED, ICE, CoinGecko, Polygon
              <br />
              Nothing herein is investment advice
            </Text>
            <Text style={{ marginTop: 16, fontSize: 10, color: COLORS.muted, margin: "16px 0 0 0" }}>
              <a
                href={`${process.env.NEXT_PUBLIC_SITE_URL}/issue/${issue.trade_date}`}
                style={{ color: COLORS.muted, textDecoration: "underline" }}
              >
                VIEW ONLINE
              </a>
              {"   ·   "}
              <a
                href={`${process.env.NEXT_PUBLIC_SITE_URL}/archive`}
                style={{ color: COLORS.muted, textDecoration: "underline" }}
              >
                ARCHIVE
              </a>
              {"   ·   "}
              <a
                href={`${process.env.NEXT_PUBLIC_SITE_URL}/unsubscribe?token={{UNSUB_TOKEN}}`}
                style={{ color: COLORS.muted, textDecoration: "underline" }}
              >
                UNSUBSCRIBE
              </a>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export default TapeIssue;
