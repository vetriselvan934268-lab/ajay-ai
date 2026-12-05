package com.nexora.hub.api;

import com.nexora.hub.account.PortalAccount;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/student")
public class StudentController {
    @GetMapping("/profile")
    public PortalAccount.AccountView profile(Authentication authentication) {
        return ((PortalAccount) authentication.getPrincipal()).toView();
    }
}
