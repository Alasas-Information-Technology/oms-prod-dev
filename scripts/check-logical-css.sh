#!/usr/bin/env bash
set -euo pipefail

# scripts/check-logical-css.sh
# Verifies that only logical CSS properties (ms-, me-, ps-, pe-, start-, end-, text-start, text-end, rounded-s, rounded-e)
# are used in the employee detail redesign files (DV3 to DV7), and fails on physical classes:
# ml- mr- pl- pr- left- right- text-left text-right rounded-l rounded-r

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# Target directory containing all DV3-DV7 components
TARGET_DIR="$REPO_ROOT/oms-prod-dev/components/oms/employees/detail"
if [[ ! -d "$TARGET_DIR" ]]; then
  # Fallback if run inside oms-prod-dev
  TARGET_DIR="$REPO_ROOT/components/oms/employees/detail"
fi

if [[ ! -d "$TARGET_DIR" ]]; then
  echo "Error: Target directory not found: $TARGET_DIR" >&2
  exit 1
fi

echo "Checking logical CSS compliance across $TARGET_DIR..."

# Regex pattern for physical Tailwind classes:
# 1. ml-[0-9a-z] or -ml-[0-9a-z]
# 2. mr-[0-9a-z] or -mr-[0-9a-z]
# 3. pl-[0-9a-z]
# 4. pr-[0-9a-z]
# 5. left-[0-9a-z] or -left-[0-9a-z]
# 6. right-[0-9a-z] or -right-[0-9a-z]
# 7. text-left
# 8. text-right
# 9. rounded-l (standalone or rounded-l-*)
# 10. rounded-r (standalone or rounded-r-*)
# Note: rounded-lg / rounded-md is NOT physical and must NOT be matched.

PHYSICAL_REGEX='(\b|-)(ml-[0-9a-z]|mr-[0-9a-z]|pl-[0-9a-z]|pr-[0-9a-z]|left-[0-9a-z]|right-[0-9a-z]|text-left\b|text-right\b|rounded-l\b|rounded-l-[0-9a-z]|rounded-r\b|rounded-r-[0-9a-z])'

VIOLATIONS=$(grep -rnE "$PHYSICAL_REGEX" "$TARGET_DIR" --exclude-dir=__tests__ || true)

if [[ -n "$VIOLATIONS" ]]; then
  echo "FAILED: Physical CSS classes found in employee detail files:" >&2
  echo "$VIOLATIONS" >&2
  echo "" >&2
  echo "Use logical equivalents instead: ms-*, me-*, ps-*, pe-*, start-*, end-*, text-start, text-end, rounded-s-*, rounded-e-*" >&2
  exit 1
fi

echo "PASSED: All files in components/oms/employees/detail/ strictly adhere to logical CSS rules!"
exit 0
