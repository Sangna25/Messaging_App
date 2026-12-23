// using .js instead of .jsx since it returns HTMl as string
// works directly with nodemailer and jsx needs react rendering

const otpEmailTemplate = (otp) => {
  return `
        <!DOCTYPE html>
        <html>
            <body>
                <h2>Verify your email</h2>
                <p>Use the following OTP to continue: </p>

                <h1>${otp}</h1>

                <p>This OTP will expire in 5 minutes.</p>
                <p>If you didn't request this code, ignore this email.</p>

            
            </body>
        
        </html>
    
    `;
};

module.exports = { otpEmailTemplate };
