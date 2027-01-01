#!/usr/bin/env bash
set -euo pipefail

# Install Node 22 (the version in app/.nvmrc) and npm 10 in their own folder, next to the Node 26 of the box.
echo "Installing Node 22 and npm 10"
npm install --global --prefix /opt/node22 --no-audit --no-fund node-linux-x64@22 npm@10

# Let every user read and run them.
chmod -R a+rX /opt/node22

# Make Node 22 the default in every login terminal.
cat > /etc/profile.d/zz-node22.sh <<'EOF'
export PATH="/opt/node22/bin:$PATH"
EOF
chmod 644 /etc/profile.d/zz-node22.sh

# Add a small helper that runs any command with Node 22, for places that are not a login terminal.
cat > /usr/local/bin/with-node22 <<'EOF'
#!/usr/bin/env bash
export PATH="/opt/node22/bin:$PATH"
exec "$@"
EOF
chmod 755 /usr/local/bin/with-node22

# Stop with an error if the version is not the one the project asks for.
node_version="$(/usr/local/bin/with-node22 node --version)"
npm_version="$(/usr/local/bin/with-node22 npm --version)"
case "$node_version" in
  v22.*) echo "Ready: Node $node_version, npm $npm_version" ;;
  *) echo "Expected Node 22 but found $node_version" >&2; exit 1 ;;
esac

# Say what this box cannot do.
echo "Not installed: Java, the Android SDK and Maestro. Android builds and phone tests do not run in this box."
echo "In a new box, run npm ci in app, website and tests/web before working there."
