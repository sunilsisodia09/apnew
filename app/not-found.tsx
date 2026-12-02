import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container page-wrap">
      <div className="empty-state">
        <h1>यह पेज नहीं मिला</h1>
        <p>हो सकता है खबर हटाई गई हो या लिंक बदल गया हो।</p>
        <Link className="btn" href="/">होम पेज पर जाएँ</Link>
      </div>
    </div>
  );
}
