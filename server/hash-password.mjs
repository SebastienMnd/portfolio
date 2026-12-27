import { hashPassword } from './auth.js';

const password = process.argv[2];
if (!password) {
  console.error('Usage: npm run hash-password -- "VotreMotDePasseSecurise"');
  process.exit(1);
}

const hash = hashPassword(password);
console.log('\nAjoute cette ligne dans ton fichier .env sur ton LXC Proxmox :\n');
console.log(`ADMIN_PASSWORD_HASH=${hash}\n`);
