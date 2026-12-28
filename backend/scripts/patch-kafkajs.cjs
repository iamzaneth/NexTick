// KafkaJS 2.2.4 reschedules a negative timeout even after the last pending request.
// Remove this workaround once https://github.com/tulios/kafkajs/issues/1751 is fixed.
const fs = require('node:fs');

if (require('kafkajs/package.json').version === '2.2.4') {
  const file = require.resolve('kafkajs/src/network/requestQueue');
  const source = fs.readFileSync(file, 'utf8');
  const method = '  scheduleCheckPendingRequests() {';
  const patched = method + '\n    if (this.pending.length === 0) return';
  if (!source.includes(patched)) {
    if (!source.includes(method)) {
      throw new Error('Unexpected KafkaJS request queue implementation');
    }
    fs.writeFileSync(file, source.replace(method, patched));
  }
}
