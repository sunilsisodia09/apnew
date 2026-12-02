"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container page-wrap">
      <div className="empty-state">
        <h1>पेज खोलने में समस्या आ गई</h1>
        <p>कृपया दोबारा कोशिश करें। समस्या बनी रहे तो वेबसाइट व्यवस्थापक से संपर्क करें।</p>
        <button className="btn" type="button" onClick={() => reset()}>दोबारा कोशिश करें</button>
        <a className="btn btn-secondary" href="/">होम पेज</a>
      </div>
    </div>
  );
}
