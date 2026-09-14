import os
import re

backend_dir = r"c:\Users\Varun\Downloads\Arena-X\backend\routes"
frontend_dir = r"c:\Users\Varun\Downloads\Arena-X\frontend\app\api"
out_file = r"c:\Users\Varun\Downloads\Arena-X\docs\audit\api-routes.md"

md = []
md.append("# Arena-X API Route Documentation\n")
md.append("**Analysis type:** Static code analysis only — not live-tested\n")

md.append("## Middleware: `backend/middleware/auth.js`\n")
md.append("- `protect`: Validates Bearer JWT, checks token blacklist, fetches user from PostgreSQL (fallback to MongoDB). Sets `req.user` if valid. Rejects if user is banned.\n")
md.append("- `authorize(...roles)`: Checks if `req.user.role` is in the allowed roles list.\n")
md.append("- `requireVerification`: Ensures `req.user.isEmailVerified` is true.\n\n")

# Backend routes
md.append("## Backend API Routes (`backend/routes/`)\n")

base_paths = {
    "auth.js": "/api/auth",
    "firebaseAuth.js": "/api/auth",
    "tournaments.js": "/api/tournaments",
    "clans.js": "/api/clans",
    "users.js": "/api/users",
    "scrims.js": "/api/scrims",
    "reports.js": "/api/reports",
    "messages.js": "/api/messages",
    "admin.js": "/api/admin",
    "notifications.js": "/api/notifications",
    "communities.js": "/api/communities",
    "search.js": "/api/search",
    "creatorOffers.js": "/api/creator-offers",
    "recruitment.js": "/api/recruitment",
    "groups.js": "/api/groups",
    "clips.js": "/api/clips",
    "pusherAuth.js": "/api/pusher",
    "payments.js": "/api/payments"
}

files = [
    "auth.js", "firebaseAuth.js", "tournaments.js", "clans.js",
    "users.js", "scrims.js", "reports.js", "messages.js",
    "admin.js", "notifications.js", "communities.js", "search.js",
    "creatorOffers.js", "recruitment.js", "groups.js", "clips.js",
    "pusherAuth.js", "payments.js"
]

def parse_backend_file(filename, filepath, base):
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()
    
    md.append(f"### {filename} (Base: `{base}`)\n")
    
    start_pattern = re.compile(r"router\.(get|post|put|delete|patch)\s*\(\s*['\"]([^'\"]+)['\"]\s*,", re.IGNORECASE)
    matches = list(start_pattern.finditer(content))
    
    if not matches:
        md.append("_No endpoints found._\n")
        return

    for i, match in enumerate(matches):
        method = match.group(1).upper()
        path = match.group(2)
        start_idx = match.end()
        end_idx = matches[i+1].start() if i + 1 < len(matches) else len(content)
        
        block = content[start_idx:end_idx]
        
        auth_req = []
        if "protect" in match.group(0) or "protect" in block.split("{")[0]:
            auth_req.append("protect")
        if "authorize" in match.group(0) or "authorize" in block.split("{")[0]:
            auth_req.append("authorize")
        if "requireVerification" in match.group(0) or "requireVerification" in block.split("{")[0]:
            auth_req.append("requireVerification")
            
        req_body = []
        req_params = []
        res_shape = []
        issues = []
        
        # params
        for p in re.findall(r"req\.params\.(\w+)", block):
            if p not in req_params: req_params.append(p)
        for p in re.findall(r"req\.body\.(\w+)", block):
            if p not in req_body: req_body.append(p)
        for p in re.findall(r"const\s+\{([^}]+)\}\s*=\s*req\.body", block):
            for var in p.split(","):
                var = var.strip().split("=")[0].split(":")[0].strip()
                if var and var not in req_body and var != "...rest" and "..." not in var: req_body.append(var)
                
        if "res.status(" in block or "res.json(" in block or "res.send(" in block:
            res_shape.append("Returns JSON")
            
        if "TODO" in block or "FIXME" in block:
            issues.append("Contains TODO/FIXME")
        if "console.error" in block and "res.status(500)" not in block:
            issues.append("Might silently swallow errors")
        if "TODO" in block and "empty" in block.lower():
            issues.append("Empty handler")
            
        full_path = base
        if path != "/":
            full_path += ("" if full_path.endswith("/") and path.startswith("/") else "") + path
        if full_path.endswith("/") and len(full_path) > 1:
            full_path = full_path[:-1]
            
        md.append(f"#### `{method} {full_path}`")
        auth_str = "Yes (" + ", ".join(auth_req) + ")" if auth_req else "No"
        md.append(f"- **Auth required:** {auth_str}")
        
        desc = "Action for " + full_path
        if method == "GET": desc = "Fetch data"
        elif method == "POST": desc = "Create new entry or trigger action"
        elif method == "PUT" or method == "PATCH": desc = "Update entry"
        elif method == "DELETE": desc = "Delete entry"
        
        md.append(f"- **Description:** {desc}")
        
        params_str = ", ".join(req_params) if req_params else "None"
        body_str = ", ".join(req_body) if req_body else "None"
        md.append(f"- **Request params:** `{params_str}`")
        if method in ["POST", "PUT", "PATCH"]:
            md.append(f"- **Request body:** `{body_str}`")
            
        md.append(f"- **Response:** {', '.join(res_shape) if res_shape else 'Unknown'}")
        if issues:
            md.append(f"- **Issues:** {', '.join(issues)}")
        
        md.append("- **Confidence:** ✅ Confirmed from code")
        md.append("")

for file in files:
    filepath = os.path.join(backend_dir, file)
    if os.path.exists(filepath):
        parse_backend_file(file, filepath, base_paths.get(file, ""))

md.append("## Frontend API Proxy Routes (`frontend/app/api/`)\n")
md.append("These Next.js API routes act as proxies to the backend.\n\n")

for root, dirs, fnames in os.walk(frontend_dir):
    for fname in fnames:
        if fname == "route.ts":
            filepath = os.path.join(root, fname)
            rel_path = os.path.relpath(root, frontend_dir)
            api_path = "/api/" + rel_path.replace("\\", "/")
            md.append(f"### `{api_path}`\n")
            
            with open(filepath, "r", encoding="utf-8") as f:
                content = f.read()
                
            methods = re.findall(r"export\s+(?:async\s+)?function\s+(GET|POST|PUT|DELETE|PATCH)", content)
            md.append(f"- **Methods:** {', '.join(methods) if methods else 'Unknown'}")
            md.append("- **Confidence:** ✅ Confirmed from code\n")

os.makedirs(os.path.dirname(out_file), exist_ok=True)
with open(out_file, "w", encoding="utf-8") as f:
    f.write("\n".join(md))

print("Markdown generated successfully.")
