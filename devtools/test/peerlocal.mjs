// A PeerJS server on this computer for the class tests (Build 23): the test browsers then never reach the public
// 0.peerjs.com. It only introduces the teacher's page and the apps, exactly as the public one does (MIT "peer" package).
// usage: NODE_PATH=<folder with node_modules/peer> node devtools/test/peerlocal.mjs <port>
import { createRequire } from 'module';
const require = createRequire(import.meta.url); const { PeerServer } = require('peer');
const port = +process.argv[2] || 9000;
PeerServer({ port, host: '127.0.0.1', path: '/', key: 'peerjs', allow_discovery: false, expire_timeout: 5000, alive_timeout: 60000, concurrent_limit: 500 }, () => console.log('peer server on ' + port));
