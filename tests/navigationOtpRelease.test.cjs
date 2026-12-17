const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const src = name => fs.readFileSync(path.join(root,name),'utf8');
test('customer login and signup have isolated OTP step and 60-second resend cooldown', () => {
  const auth = src('app/user/login.tsx');
  assert.match(auth, /!isOtpSent \? \(/);
  assert.match(auth, /setResendAvailableAt\(Date\.now\(\) \+ 60_000\)/);
  assert.match(auth, /disabled=\{isLoading \|\| resendRemaining > 0\}/);
  assert.match(auth, /handleVerifyOtp/);
  assert.match(auth, /isRegisterMode \? "Verify & Register" : "Submit"/);
  assert.ok(auth.includes('value.replace(/\\D/g, "")'));
});
test('all important Android back routes have role home fallbacks', () => {
  const nav = src('components/role-back-handler.tsx');
  for (const screen of ['/user/active-booking','/user/history','/user/profile','/user/rating','/worker/active-duty','/worker/duty-in-progress','/worker/wallet','/worker/history','/worker/rate-client']) {
    assert.ok(nav.includes('"'+screen+'"'), `${screen} requires a back fallback`);
  }
  assert.match(nav,/BackHandler\.exitApp\(\)/);
  assert.match(nav,/user\/payment-return/);
});
test('active worker has a clear one-tap control, inactive worker retains hold', () => {
  const worker = src('app/worker/dashboard.tsx');
  assert.match(worker,/isIdle \? \(/);
  assert.match(worker,/onPress=\{returnToCurrentWork\}/);
  assert.match(worker,/t\(isPool \? "View Pool" : "Continue Work"\)/);
  assert.match(worker,/onPressIn=\{startFullDayHold\}/);
});
test('notification receipt alone no longer navigates worker into a new screen', () => {
  const layout = src('app/_layout.tsx');
  assert.match(layout,/addNotificationResponseReceivedListener/);
  assert.match(layout,/addNotificationReceivedListener\(\(\) => \{\}\)/);
});
