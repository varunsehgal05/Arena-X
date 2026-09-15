const fs = require('fs');
let code = fs.readFileSync('frontend/components/WalletCard.tsx', 'utf8');
code = code.replace(
    /{ balance, balanceHistory, onWithdrawClick }/g,
    '{ balance, balanceHistory, onWithdrawClick, onDepositClick }'
);
if (code.includes('onDepositClick }')) {
    fs.writeFileSync('frontend/components/WalletCard.tsx', code);
    console.log('Successfully patched WalletCard.tsx');
} else {
    console.log('Failed to match WalletCard parameters string.');
}
