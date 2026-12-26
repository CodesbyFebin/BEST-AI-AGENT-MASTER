import tls from "node:tls";

const hostname = "bestaiagent.in";
const socket = tls.connect({ host: hostname, port: 443, servername: hostname, rejectUnauthorized: true, minVersion: "TLSv1.2" });
socket.setTimeout(15000, () => socket.destroy(new Error("TLS connection timeout")));
socket.once("secureConnect", () => {
  const cert = socket.getPeerCertificate();
  const remainingDays = (Date.parse(cert.valid_to) - Date.now()) / 86400000;
  const report = {
    hostname, authorized: socket.authorized, protocol: socket.getProtocol(),
    issuer: cert.issuer, subject: cert.subject, validTo: cert.valid_to, remainingDays,
    fingerprint256: cert.fingerprint256
  };
  console.log(JSON.stringify(report, null, 2));
  if (!socket.authorized || !Number.isFinite(remainingDays) || remainingDays < 7) process.exitCode = 1;
  socket.end();
});
socket.once("error", (error) => { console.error(error.message); process.exitCode = 1; });
