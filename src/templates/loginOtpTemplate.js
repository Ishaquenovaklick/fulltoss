
module.exports = function loginOtpTemplate({ siteName, username, otp }) {
    return `
  <div style="font-family: Arial, sans-serif; background:#f4f6f8; padding:30px;">
    <div style="max-width:600px; margin:auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.08);">

      <div style="background:#111827; padding:20px; text-align:center;">
        <h1 style="margin:0; color:#ffffff; font-size:22px; letter-spacing:0.5px;">
          ${siteName}
        </h1>
        <p style="margin:6px 0 0; color:#d1d5db; font-size:14px;">
          Login OTP Verification
        </p>
      </div>

      <div style="padding:25px;">
        <p style="font-size:15px; color:#111827; margin:0 0 12px;">
          Hello <b>${username}</b>,
        </p>

        <p style="font-size:14px; color:#374151; line-height:1.6; margin:0 0 18px;">
          We received a request to login to your <b>${siteName}</b> account.
          Please use the OTP below to continue:
        </p>

        <div style="text-align:center; margin:25px 0;">
          <span style="
            display:inline-block;
            font-size:28px;
            font-weight:bold;
            letter-spacing:8px;
            padding:14px 22px;
            background:#f3f4f6;
            color:#111827;
            border-radius:10px;
            border:1px dashed #9ca3af;
          ">
            ${otp}
          </span>
        </div>

        <p style="font-size:13px; color:#6b7280; margin:0 0 10px;">
          ⏳ This OTP is valid for <b>10 minutes</b>.
        </p>

        <p style="font-size:13px; color:#6b7280; margin:0;">
          If you did not request this login, please ignore this email or change your password immediately.
        </p>
      </div>

      <div style="background:#f9fafb; padding:16px; text-align:center; border-top:1px solid #e5e7eb;">
        <p style="margin:0; font-size:12px; color:#6b7280;">
          © ${new Date().getFullYear()} ${siteName}. All rights reserved.
        </p>
      </div>
    </div>
  </div>
  `;
};
