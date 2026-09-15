const fs = require('fs');
let code = fs.readFileSync('frontend/app/tournaments/create/page.tsx', 'utf8');

// 1. TDM Mutually Exclusive Logic
if (!code.includes('m === "TDM"')) {
    code = code.replace(
        /if \(selectedModes\.includes\(m\)\) {[\s\S]*?updated = \[\.\.\.selectedModes, m\];\n\s*}/,
        `if (selectedModes.includes(m)) {
      updated = selectedModes.filter(x => x !== m);
    } else {
      if (m === "TDM" || m === "4v4 TDM") {
        updated = [m];
      } else {
        updated = selectedModes.filter(x => x !== "TDM" && x !== "4v4 TDM");
        updated.push(m);
      }
    }`
    );
}

// 2. Custom Map Option
if (!code.includes('if (!availableMaps.includes("Custom")) availableMaps.push("Custom");')) {
    code = code.replace(
        /availableMaps\.push\(mapName\);\n\s*}\n\s*}\);\n\s*}\);/,
        `$&
  if (!availableMaps.includes("Custom") && availableMaps.length > 0) availableMaps.push("Custom");`
    );
}

// 3. Custom Map Text Input + Update handleSubmit payload
if (!code.includes('setCustomMapName')) {
    code = code.replace(
        /const \[isSubmitting, setIsSubmitting\] = useState\(false\);/,
        `$&
  const [customMapName, setCustomMapName] = useState("");`
    );

    code = code.replace(
        /map: form\.map,/,
        `map: form.map.includes("Custom") && customMapName ? form.map.replace("Custom", customMapName) : form.map,`
    );

    code = code.replace(
        /{selectedMaps\.map\(m => \(/,
        `{selectedMaps.includes("Custom") && (
       <div style={{ padding: "8px 10px", background: "rgba(0,0,0,0.2)", borderRadius: 6, marginBottom: 8 }}>
         <label style={{...labelStyle, fontSize: "0.75rem"}}>Enter Custom Map Name *</label>
         <input type="text" value={customMapName} onChange={e => setCustomMapName(e.target.value)} placeholder="e.g. Shipment" className="input-arena input-field" style={{padding: "6px 10px", fontSize:"0.8rem"}} />
       </div>
    )}
    $&`
    );
}

// 4. Max Teams 64 Ceiling & TDM 128 Max Players Logic in handleSubmit
if (!code.includes('Max teams cannot exceed 64')) {
    code = code.replace(
        /if \(!form\.maxTeams\.trim\(\)\) {\s*setError\("Max Teams limit is required\."\);\s*return;\s*}/,
        `$&
    const maxT = Number(form.maxTeams);
    if (isNaN(maxT) || maxT < 2) {
      setError("Max teams must be at least 2.");
      return;
    }
    if (selectedModes.includes("TDM") || selectedModes.includes("4v4 TDM")) {
      if (maxT > 128) {
        setError("For TDM, maximum allowed teams/players is 128.");
        return;
      }
    } else {
      if (maxT > 64) {
        setError("Max teams cannot exceed 64 for team-based modes.");
        return;
      }
    }`
    );
}

// Add note to UI about TDM 128 Limit and Team 64 Limit
if (!code.includes('Max: 64 (128 for TDM)')) {
    code = code.replace(
        /<label className="label-caps" style={labelStyle}>Max Teams Limit \*/,
        `$& 
    <span style={{textTransform: "none", color: "var(--cyan)", fontSize:"0.7rem", marginLeft: 4}}>(Max: 64 | TDM: 128)</span>`
    );
}

fs.writeFileSync('frontend/app/tournaments/create/page.tsx', code);
console.log("Tournament logic upgraded.");
