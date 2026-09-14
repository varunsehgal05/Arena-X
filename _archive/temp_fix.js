const fs = require('fs');
let c = fs.readFileSync('frontend/app/auth/page.tsx', 'utf8');

if (!c.includes('regForm')) {
  c = c.replace('const [otpCode, setOtpCode] = useState(\"\");', 'const [otpCode, setOtpCode] = useState(\"\");\n  const [regForm, setRegForm] = useState({ name: \"\", username: \"\", email: \"\", password: \"\" });');

  c = c.replace('const name = regNameRef.current?.value?.trim();', 'const name = regForm.name.trim();');
  c = c.replace('const username = regUsernameRef.current?.value?.trim();', 'const username = regForm.username.trim();');
  c = c.replace('const email = regEmailRef.current?.value?.trim();', 'const email = regForm.email.trim();');
  c = c.replace('const password = regPasswordRef.current?.value;', 'const password = regForm.password;');

  c = c.replace('<input ref={regNameRef} type=\"text\"', '<input value={regForm.name} onChange={e=>setRegForm({...regForm, name: e.target.value})} type=\"text\"');
  c = c.replace('<input ref={regUsernameRef} type=\"text\"', '<input value={regForm.username} onChange={e=>setRegForm({...regForm, username: e.target.value})} type=\"text\"');
  c = c.replace('<input ref={regEmailRef} type=\"email\"', '<input value={regForm.email} onChange={e=>setRegForm({...regForm, email: e.target.value})} type=\"email\"');
  c = c.replace('<input ref={regPasswordRef} type={showPass ? \"text\" : \"password\"}', '<input value={regForm.password} onChange={e=>setRegForm({...regForm, password: e.target.value})} type={showPass ? \"text\" : \"password\"}');

  fs.writeFileSync('frontend/app/auth/page.tsx', c);
}
console.log('SUCCESS');
