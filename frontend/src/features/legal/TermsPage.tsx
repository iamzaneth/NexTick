import LegalPageLayout, { type LegalSection } from './LegalPageLayout';

const sections: LegalSection[] = [
  {
    id: 'service',
    title: 'What NexTick provides',
    content: (
      <>
        <p>
          NexTick is a read-only tool for exploring public Binance cryptocurrency market data. The{' '}
          <a href="/">Trading</a> workspace shows historical and live candlesticks, volume,
          configurable technical indicators, Market Trades and a partial Order Book. The{' '}
          <a href="/pipeline">Pipeline</a> monitor shows how that data reaches your browser.
        </p>
        <p>
          NexTick has no user accounts, sign-in or paid subscriptions. It does not operate an
          exchange or brokerage, connect to your exchange account, provide wallets, hold or transfer
          funds, or accept, route or execute orders.
        </p>
      </>
    ),
  },
  {
    id: 'market-risk',
    title: 'Informational use and market risk',
    label: 'Use and market risk',
    content: (
      <>
        <p>
          NexTick provides information for education and demonstration. It offers no investment,
          financial, trading, tax, accounting or legal advice. Nothing displayed is an offer,
          solicitation or recommendation to buy, sell or hold an asset. Indicators summarize the
          available candle history and cannot predict future prices.
        </p>
        <p>
          Cryptocurrency prices can change quickly and you could lose your entire investment. Verify
          the data independently before making decisions. You are responsible for assessing risk,
          following applicable laws and making your own financial decisions. Do not rely on NexTick
          alone or use it where missing or delayed updates could cause a loss.
        </p>
      </>
    ),
  },
  {
    id: 'market-data',
    title: 'Reading market data',
    content: (
      <ul>
        <li>
          <strong>Candles and indicators.</strong> NexTick builds live candles from trades and
          combines one-minute candles for longer historical intervals. It can use Binance data to
          fill gaps in recent history. Updates to an open candle or corrections to earlier candles
          can change prices and indicators. The market summary shows the percentage change from open
          to close for the latest candle in the selected interval.
        </li>
        <li>
          <strong>Order Book.</strong> Each snapshot covers up to 20 price levels per side. Grouping
          and screen space can reduce the number of rows shown. The center price uses the latest
          available trade or, if none is available, the midpoint between the best bid and ask. The
          displayed depth and prices do not guarantee that a trade could be filled.
        </li>
        <li>
          <strong>Switching markets.</strong> The previous symbol or interval stays on screen while
          a new selection loads and can remain if loading fails. Check the active symbol and
          interval. Market Trades and the Order Book may initially show cached data and update
          independently of the chart.
        </li>
      </ul>
    ),
  },
  {
    id: 'pipeline',
    title: 'Pipeline and connection status',
    label: 'Pipeline and status',
    content: (
      <>
        <p>
          Pipeline shows service health, worker reports and market traffic. Its rate charts cover
          all configured symbols. The Socket.IO inspector counts events delivered to this tab for
          the selected market. Reconnecting can replay cached candles, so the counts may differ.
        </p>
        <p>
          “Connected” means the workspace socket is connected and the latest API health check
          succeeded. It does not guarantee that every worker or stream is up to date. “Last known
          data” shows a previous snapshot after a failed refresh. “No signal” means a worker report
          is unavailable. These readings alone cannot confirm an outage or the freshness of a price.
        </p>
      </>
    ),
  },
  {
    id: 'availability',
    title: 'Availability and changes',
    content: (
      <>
        <p>
          NexTick does not guarantee the accuracy, completeness, order, timeliness or availability
          of market data or monitoring results. Network failures, restarts, historical repairs or
          third-party outages can delay, duplicate or interrupt updates. Values may differ from
          those shown by Binance or other providers.
        </p>
        <p>
          NexTick may change, suspend or discontinue features, markets, intervals, data sources or
          the service as a whole at any time.
        </p>
      </>
    ),
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    content: (
      <>
        <ul>
          <li>Follow applicable laws and respect the rights of others.</li>
          <li>
            Do not attempt unauthorized access, introduce malware or probe the service for
            vulnerabilities without permission.
          </li>
          <li>
            Do not bypass technical limits or disrupt the service through excessive requests,
            automated polling or repeated socket connections and subscriptions.
          </li>
          <li>
            Do not misrepresent market data or service status as guaranteed or official, or use
            NexTick for fraudulent, misleading or harmful activity.
          </li>
        </ul>
        <p>
          NexTick may restrict or block access when reasonably necessary to protect the service, its
          users or third parties.
        </p>
      </>
    ),
  },
  {
    id: 'ownership',
    title: 'Ownership and third parties',
    content: (
      <>
        <p>
          The NexTick name, interface and original materials belong to their respective owners.
          Market data, trademarks and third-party software remain subject to their owners’ rights
          and applicable terms. These Terms do not transfer ownership or grant permission to misuse
          a trademark.
        </p>
        <p>
          Binance supplies public market data under its own terms. NexTick is independent of Binance
          and claims no sponsorship or endorsement. Pipeline uses React Flow to display the data
          path.
        </p>
        <p>
          TradingView Lightweight Charts™
          <br />
          Copyright (с) 2025 TradingView, Inc.{' '}
          <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer">
            https://www.tradingview.com/
          </a>
        </p>
      </>
    ),
  },
  {
    id: 'warranties',
    title: 'Disclaimer of warranties',
    content: (
      <p>
        To the fullest extent permitted by applicable law, NexTick is provided “as is” and “as
        available,” without warranties of any kind, express or implied, including warranties of
        accuracy, reliability, availability, fitness for a particular purpose, non-infringement, or
        that the service will be secure or error-free. Some jurisdictions do not allow certain
        warranty exclusions, so those exclusions apply only to the extent permitted by law.
      </p>
    ),
  },
  {
    id: 'liability',
    title: 'Limitation of liability',
    content: (
      <p>
        To the fullest extent permitted by applicable law, NexTick’s owner, maintainers and
        contributors will not be liable for indirect, incidental, special, consequential, exemplary
        or punitive damages, or for lost profits, trading losses, lost data, loss of goodwill or
        service interruption arising from or related to your use of, or inability to use, NexTick.
        Nothing in these Terms excludes liability that cannot lawfully be excluded or limits
        mandatory consumer rights.
      </p>
    ),
  },
  {
    id: 'privacy',
    title: 'Privacy',
    content: (
      <p>
        The <a href="/privacy">Privacy Policy</a> explains what your browser sends to NexTick, what
        stays on your device and how the service handles technical logs. It forms part of these
        Terms.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to these Terms',
    content: (
      <p>
        These Terms may change as the service, data practices or legal obligations change. The date
        above identifies the latest revision. Continued use after publication means you accept the
        revised Terms to the extent permitted by applicable law.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPageLayout
      page="terms"
      updatedAt="December 27, 2026"
      intro="These Terms cover the NexTick website, REST API and Socket.IO streams. By using NexTick, you agree to these Terms. If you do not agree, do not use the service."
      sections={sections}
    />
  );
}
