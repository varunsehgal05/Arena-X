const fs = require('fs');

let postCode = fs.readFileSync('frontend/app/scrims/post/page.tsx', 'utf8');

// Replace members numeric input with lineup selection array and 5-7 limitation
if (!postCode.includes('selectedLineup')) {
    // Inject state
    postCode = postCode.replace(
        /const \[submitted, setSubmitted\] = useState\(false\);/,
        `$&
  const [selectedLineup, setSelectedLineup] = useState<string[]>([]);
  const [clanRoster, setClanRoster] = useState<any[]>([]);
  const toggleLineup = (username: string) => setSelectedLineup(prev => prev.includes(username) ? prev.filter(x => x !== username) : [...prev, username]);`
    );

    // Inject use effect api fetch
    postCode = postCode.replace(
        /if \(u\.clan\) {/,
        `$&
          api.clans.getOne(getUserId(u.clan)).then(c => {
             if (c.data && c.data.clan && c.data.clan.members) {
                 setClanRoster(c.data.clan.members);
             }
          }).catch(e => console.log(e));`
    );

    // Validate lineup size 5 to 7
    postCode = postCode.replace(
        /if \(!form\.members\.trim\(\) \|\| isNaN\(Number\(form\.members\)\) \|\| Number\(form\.members\) < 1\) {[\s\S]*?return;\n\s*}/,
        `if (selectedLineup.length < 5 || selectedLineup.length > 7) {
      setError("Squad Size must be exactly 5, 6, or 7 members. Please select members from the layout.");
      return;
    }`
    );

    // Include lineup array in payload & set members to length count
    postCode = postCode.replace(
        /members: form\.members,/,
        `members: selectedLineup.length, lineup: selectedLineup.join(", "),`
    );

    // Render Checkboxes instead of numeric input
    postCode = postCode.replace(
        /<div>\s*<label className="label-caps"[^>]*>Squad Size \(Players\) \*\s*<\/label>\s*<input type="number"[^>]*>\s*<\/div>/,
        `<div>
       <label className="label-caps" style={labelStyle}>Select Lineup (5-7 players) *</label>
       {clanRoster.length === 0 ? <div style={{color:'var(--outline)', fontSize:14}}>Loading clan roster...</div> : 
        <div style={{display:'flex', flexDirection:'column', gap:8, maxHeight:150, overflowY:'auto', background:'rgba(0,0,0,0.2)', padding:12, borderRadius:8}}>
          {clanRoster.map(m => (
            <label key={m.user._id || m.user} style={{display:'flex', alignItems:'center', gap:8, fontSize:'0.85rem', color:'var(--on-surface-variant)'}}>
              <input type="checkbox" checked={selectedLineup.includes(m.user.username || m.user.name)} onChange={() => toggleLineup(m.user.username || m.user.name)} />
              {m.user.username || m.user.name || "Clan Member"}
            </label>
          ))}
        </div>
       }
     </div>`
    );

    fs.writeFileSync('frontend/app/scrims/post/page.tsx', postCode);
    console.log("scrims/post/page.tsx patched successfully.");
}
