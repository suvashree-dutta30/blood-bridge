package Blood.Donation.service;

import Blood.Donation.exception.InvalidRequestException;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/** Sends one-time sign-in codes. Requires SMTP configuration; never logs the code. */
@Service
public class VerificationMailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${app.auth.otp.mail-from:no-reply@bloodbridge.org}")
    private String mailFrom;

    public VerificationMailService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    public boolean isConfigured() {
        return !mailHost.isBlank() && mailSenderProvider.getIfAvailable() != null;
    }

    public void sendCode(String email, String code) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (mailHost.isBlank() || sender == null) {
            throw new InvalidRequestException(
                    "Email delivery is not configured on this server. Contact the administrator.");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailFrom);
        message.setTo(email);
        message.setSubject("BloodBridge sign-in code");
        message.setText("Your BloodBridge verification code is: " + code
                + "\n\nIt expires shortly and can be used once. If you did not request it, ignore this email.");
        sender.send(message);
    }
}
