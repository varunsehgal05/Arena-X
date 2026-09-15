const fs = require('fs');
let code = fs.readFileSync('frontend/components/WalletCard.tsx', 'utf8');
code = code.replace(
    /onWithdrawClick(\s*)}:\s*WalletCardProps/,
    "onWithdrawClick, onDepositClick$1}: WalletCardProps"
);
fs.writeFileSync('frontend/components/WalletCard.tsx', code);
console.log('Successfully patched WalletCard.tsx signature');
