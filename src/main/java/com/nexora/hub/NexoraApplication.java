package com.nexora.hub;

import com.nexora.hub.account.PortalAccount;
import com.nexora.hub.account.PortalAccountRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.StringUtils;

@SpringBootApplication
public class NexoraApplication {
    public static void main(String[] args) {
        SpringApplication.run(NexoraApplication.class, args);
    }

    @Bean
    CommandLineRunner bootstrapAdmin(
            PortalAccountRepository accounts,
            PasswordEncoder passwordEncoder,
            @Value("${nexora.admin.email:}") String email,
            @Value("${nexora.admin.password:}") String password) {
        return args -> {
            if (!StringUtils.hasText(email) || !StringUtils.hasText(password)) {
                return;
            }
            accounts.findByEmailIgnoreCase(email).orElseGet(() -> accounts.save(
                    PortalAccount.admin(email.trim().toLowerCase(), passwordEncoder.encode(password))));
        };
    }
}
