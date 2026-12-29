#!/usr/bin/env bash
# Changes made to the installed copies of other people's games. deploy-games.sh
# runs this after copying fresh files, so the changes survive every update.
# Usage: patch-games.sh mystery <installed-dir>
#        patch-games.sh island  <installed-dir> <domain>
set -euo pipefail

GAME="${1:?Usage: patch-games.sh mystery|island <dir> [domain]}"
DIR="${2:?Missing game directory}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
warn() { printf '\033[1;33mWarning:\033[0m %s\n' "$*"; }

case "$GAME" in
  mystery)
    BACK='<a href="/games/" style="display:block;padding:6px 12px;font:14px/1.4 sans-serif;background:#222;color:#fff">\&larr; Games at rhaelyxs.dev</a>'
    for page in "$DIR/index.html" "$DIR/walkthrough.html"; do
      # Remove Google Analytics: the loader tag and the inline setup after it.
      perl -0pi -e 's{<!-- Google tag \(gtag\.js\) -->\s*<script[^>]*googletagmanager[^>]*></script>\s*<script>.*?</script>\s*}{}s' "$page"
      grep -q 'googletagmanager' "$page" && warn "Google Analytics is still in $page"
      grep -q 'href="/games/"' "$page" || sed -i -E "s|(<body[^>]*>)|\1\n    $BACK|" "$page"
      grep -q 'href="/games/"' "$page" || warn "Could not add the back link to $page"
    done
    ;;
  island)
    DOMAIN="${3:?Missing domain}"
    # The bundled PDF library does not run on PHP 8: use Ubuntu's php-tcpdf.
    sed -i "s#require_once('tcpdf/tcpdf.php');#require_once('/usr/share/php/tcpdf/tcpdf.php');#" "$DIR/cert.php"
    grep -q "/usr/share/php/tcpdf/tcpdf.php" "$DIR/cert.php" || warn "Could not point cert.php at php-tcpdf"
    # The printed verification address must lead to this server, where the ID exists.
    sed -i "s#https://sql-island.cs.uni-kl.de/cert.php#https://$DOMAIN/games/sql-island/cert.php#" "$DIR/cert.php"
    grep -q "https://$DOMAIN/games/sql-island/cert.php" "$DIR/cert.php" || warn "Could not change the certificate address"
    # Back link at the top, layout fixes at the end.
    if ! grep -q 'class="site-back"' "$DIR/index.php"; then
      sed -i -E 's#(<body[^>]*>)#\1\n    <a class="site-back" href="/games/">\&larr; Games at rhaelyxs.dev</a>#' "$DIR/index.php"
      FIX="$HERE/sqlisland-fix.html" perl -0pi -e 'BEGIN { local $/; open my $f, "<", $ENV{FIX} or die; $fix = <$f> } s{</body>}{$fix</body>}' "$DIR/index.php"
    fi
    grep -q 'joyride-tip-guide' "$DIR/index.php" || warn "Could not add the SQL Island layout fix"
    ;;
  *)
    echo "Unknown game: $GAME" >&2
    exit 1
    ;;
esac
