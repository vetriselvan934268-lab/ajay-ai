package com.nexora.hub.api;

import com.nexora.hub.account.PortalAccount;
import com.nexora.hub.account.PortalAccountRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/students")
public class AdminController {
    private final PortalAccountRepository accounts;
    private final PasswordEncoder passwordEncoder;

    public AdminController(PortalAccountRepository accounts, PasswordEncoder passwordEncoder) {
        this.accounts = accounts;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    public List<PortalAccount.AccountView> students(@RequestParam(required = false) String q) {
        return accounts.findAllByRoleOrderByCreatedAtDesc("STUDENT").stream()
                .filter(account -> q == null || q.isBlank()
                        || (account.getFullName() + " " + account.getEmail() + " " + account.getStudentId())
                        .toLowerCase().contains(q.trim().toLowerCase()))
                .map(PortalAccount::toView)
                .toList();
    }

    @PostMapping
    public PortalAccount.AccountView create(@Valid @RequestBody ApiModels.StudentCreateRequest body) {
        String email = body.email().trim().toLowerCase();
        String studentId = body.studentId().trim();
        if (accounts.findByEmailIgnoreCase(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That email already has an account");
        }
        if (accounts.existsByStudentIdIgnoreCase(studentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That student ID is already registered");
        }
        PortalAccount account = PortalAccount.student(email, passwordEncoder.encode(body.password()),
                body.fullName().trim(), studentId, body.department().trim(), body.studyYear(),
                body.phone() == null ? null : body.phone().trim());
        return accounts.save(account).toView();
    }
}
