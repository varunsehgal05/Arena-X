const fs = require('fs');
const file = 'app/globals.css';
let content = fs.readFileSync(file, 'utf8');
const lines = content.split('\n');
const startIdx = lines.findIndex(l => l.includes('G l o b a l   G l a s s'));

if (startIdx !== -1) {
    let clean = lines.slice(0, startIdx).join('\n');
    clean += `\n/* %% Global Glass Class Override (21st.dev site-wide sweep) %% */
.glass {
    background: rgba(18, 18, 18, 0.5) !important;
    backdrop-filter: blur(16px) !important;
    -webkit-backdrop-filter: blur(16px) !important;
    border: 1px solid rgba(255, 255, 255, 0.08) !important;
    border-radius: 16px !important;
    transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1) !important;
    position: relative;
    overflow: hidden;
}
.glass::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 50% 0%, rgba(92, 221, 165, 0.15), transparent 70%);
    opacity: 0;
    transition: opacity 0.4s ease;
    pointer-events: none;
}
.glass.glass-hover:hover::before, .glass:hover::before {
    opacity: 1 !important;
}
.glass.glass-hover:hover, .glass:hover {
    border-color: rgba(92, 221, 165, 0.5) !important;
    background: rgba(26, 26, 26, 0.8) !important;
    transform: translateY(-4px) !important;
    box-shadow: 0 10px 40px rgba(92, 221, 165, 0.15) !important;
}

/* %% Responsive Display Utilities %% */
@media (min-width: 768px) {
    .mobile-only, .mobile-only-flex, .mobile-only-block {
        display: none !important;
    }
}
@media (max-width: 767px) {
    .desktop-only, .desktop-only-flex, .desktop-only-block {
        display: none !important;
    }
}
`;
    fs.writeFileSync(file, clean);
    console.log('Successfully repaired globals.css');
} else {
    console.log('Target string not found');
}
