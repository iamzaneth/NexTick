import LegalPageLayout, { type LegalSection } from './LegalPageLayout';

const sections: LegalSection[] = [
  {
    id: 'scope',
    title: 'Scope',
    content: (
      <p>
        This policy covers the NexTick website, REST API and Socket.IO streams described in the{' '}
        <a href="/terms">Terms of Service</a>. NexTick is read-only. It has no sign-in, paid
        subscriptions, wallets or order entry. It does not ask for your name, email, payment
        information, wallet address, private keys or exchange credentials.
      </p>
    ),
  },
  {
    id: 'market-requests',
    title: 'Market requests and subscriptions',
    label: 'Market requests',
    content: (
      <>
        <p>
          Trading requests up to 2,000 candles at a time from <code>/candles</code>. The request
          includes the symbol, interval and history limit. The chart may repeat the request after a
          reconnect, a failed load or a gap in recent history.
        </p>
        <p>
          Both Trading and Pipeline send the symbol to join or leave Socket.IO streams for trades
          and order book depth. Candle subscriptions also include the interval. The client rejoins
          active streams after reconnecting.
        </p>
        <p>
          When you switch symbols, Trading may briefly receive trades and depth for both markets
          while the new chart loads. Hiding a table or expanding the chart leaves its data stream
          active.
        </p>
      </>
    ),
  },
  {
    id: 'monitoring',
    title: 'Health checks and Pipeline monitoring',
    label: 'Health checks and Pipeline',
    content: (
      <>
        <p>
          The footer requests <code>/health</code> when any page opens and every 30 seconds
          afterward. This checks whether the API reports Kafka and QuestDB as available. Terms and
          Privacy also run this check, but they do not subscribe to market streams.
        </p>
        <p>
          While the Pipeline tab is visible, it requests <code>/pipeline</code> about every two
          seconds. The response contains service status, market message counts, timestamps and
          reports from the producer, candle processor and history backfill job. Neither status
          request includes your selected symbol or interval.
        </p>
        <p>
          The monitor keeps recent reports, the latest market events, arrival times and counts in
          this tab’s memory. It uses them to draw rate charts and show what reached your browser. It
          does not upload these local counts or save them in browser storage. Hiding the tab pauses
          Pipeline polling, but socket updates and footer checks may continue.
        </p>
      </>
    ),
  },
  {
    id: 'browser-storage',
    title: 'Browser storage and cookies',
    content: (
      <>
        <p>
          <strong>Chart preferences.</strong> Trading uses <code>sessionStorage</code> to restore
          indicator settings and visibility, zoom and pane sizes in the same tab. These settings
          stay in your browser under <code>nextick:trading-chart:preferences:v1</code>. They
          normally expire when the tab’s session ends.
        </p>
        <p>
          <strong>Market data.</strong> Trading uses <code>localStorage</code> to show recent
          trades, a partial order book and the last trade price and direction while updates load.
          The keys start with <code>nextick:market-trades:v2:</code> or{' '}
          <code>nextick:order-book:v2:</code> and end with the market symbol. Someone with access to
          this browser profile could see which markets it loaded.
        </p>
        <p>
          NexTick ignores cache entries saved more than five minutes ago. Older entries can stay on
          the device until overwritten or removed. Clearing site data removes both the market cache
          and chart preferences.
        </p>
        <p>
          <strong>Cookies.</strong> NexTick does not set cookies for sign-in, preferences, analytics
          or advertising. Its Socket.IO connection allows credentials, so the browser may send
          existing cookies for the API’s domain if your cookie settings permit it.
        </p>
      </>
    ),
  },
  {
    id: 'logs',
    title: 'Connection data and logs',
    content: (
      <>
        <p>
          The API logs the symbol, interval and limit for candle queries. It also records
          timestamps, errors, Socket.IO connection IDs and when a connection joins or leaves a
          candle room. The web server, network proxy or hosting provider may also receive your IP
          address, browser user agent, requested URL and request time.
        </p>
        <p>
          These records help operators diagnose failures, investigate abuse and maintain the
          service. Your browser may also show status messages and errors in its console. NexTick
          does not automatically forward those messages to an analytics or error reporting service.
        </p>
      </>
    ),
  },
  {
    id: 'retention',
    title: 'Market data and retention',
    content: (
      <>
        <p>
          NexTick’s servers obtain public trades, order book snapshots and historical candles from
          Binance. Your browser receives market data from NexTick without connecting directly to
          Binance. Kafka carries public market events and QuestDB stores closed one-minute candles
          for chart history. The Market Trades panel shows public exchange activity. NexTick has no
          access to your personal trading history.
        </p>
        <p>
          The site operator and hosting providers determine how long they keep server and
          infrastructure logs. NexTick sets no single retention period for those logs. Clearing
          browser data does not delete server records.
        </p>
      </>
    ),
  },
  {
    id: 'providers',
    title: 'Service providers and disclosure',
    label: 'Providers and disclosure',
    content: (
      <>
        <p>
          Providers that host the website, API, data pipeline or logs may process technical
          information to operate those services. An operator may disclose information when
          reasonably necessary to comply with law, respond to valid legal requests, investigate
          fraud or security incidents, or protect people and their rights.
        </p>
        <p>
          NexTick does not sell personal information or use it for targeted advertising. If you
          follow an external link, the destination site handles your visit under its own privacy
          policy.
        </p>
      </>
    ),
  },
  {
    id: 'security',
    title: 'Security and processing locations',
    label: 'Security and locations',
    content: (
      <p>
        No internet transmission or storage system is completely secure. Depending on where the
        operator and its providers run the service, they may process technical data outside your
        country under the laws of those locations.
      </p>
    ),
  },
  {
    id: 'choices',
    title: 'Your choices and rights',
    content: (
      <>
        <p>
          Close NexTick tabs to stop new requests from them. Use your browser settings to clear site
          data or restrict cookies. If storage is unavailable, chart settings and recent market data
          may be lost on reload.
        </p>
        <p>
          There is no account profile to edit or delete. Depending on applicable law, you may be
          able to request access to, correction of or deletion of personal data in logs, or to
          restrict or object to its processing. Direct requests to the operator of the site you
          used.
        </p>
      </>
    ),
  },
  {
    id: 'children',
    title: 'Children’s privacy',
    content: (
      <p>
        NexTick is a general-audience tool. It does not target children or knowingly request
        personal information from them. If you believe a child has provided personal data, contact
        the site operator privately so they can review the matter.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    content: (
      <p>
        This policy may change as NexTick’s features, providers or data practices change. The date
        above identifies the latest revision.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPageLayout
      page="privacy"
      updatedAt="December 27, 2026"
      intro="NexTick works without an account. This policy explains what your browser sends when you use Trading or Pipeline, what it stores locally and what the server may log."
      sections={sections}
    />
  );
}
