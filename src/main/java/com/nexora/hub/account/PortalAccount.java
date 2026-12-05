package com.nexora.hub.account;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

@Entity
@Table(name = "portal_accounts")
public class PortalAccount implements UserDetails {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 190)
    private String email;

    @JsonIgnore
    @Column(nullable = false, length = 100)
    private String passwordHash;

    @Column(nullable = false, length = 20)
    private String role;

    @Column(nullable = false, length = 120)
    private String fullName;

    @Column(unique = true, length = 40)
    private String studentId;

    @Column(length = 100)
    private String department;

    private Integer studyYear;

    @Column(length = 30)
    private String phone;

    private Instant createdAt = Instant.now();

    protected PortalAccount() {
    }

    public static PortalAccount admin(String email, String passwordHash) {
        PortalAccount account = new PortalAccount();
        account.email = email;
        account.passwordHash = passwordHash;
        account.role = "ADMIN";
        account.fullName = "Nexora Administrator";
        return account;
    }

    public static PortalAccount student(String email, String passwordHash, String fullName,
                                        String studentId, String department, Integer studyYear, String phone) {
        PortalAccount account = new PortalAccount();
        account.email = email;
        account.passwordHash = passwordHash;
        account.role = "STUDENT";
        account.fullName = fullName;
        account.studentId = studentId;
        account.department = department;
        account.studyYear = studyYear;
        account.phone = phone;
        return account;
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public String getFullName() { return fullName; }
    public String getStudentId() { return studentId; }
    public String getDepartment() { return department; }
    public Integer getStudyYear() { return studyYear; }
    public String getPhone() { return phone; }
    public Instant getCreatedAt() { return createdAt; }

    public AccountView toView() {
        return new AccountView(id, email, role, fullName, studentId, department, studyYear, phone, createdAt);
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role));
    }

    @Override
    public String getPassword() { return passwordHash; }

    @Override
    public String getUsername() { return email; }

    @Override
    public boolean isAccountNonExpired() { return true; }

    @Override
    public boolean isAccountNonLocked() { return true; }

    @Override
    public boolean isCredentialsNonExpired() { return true; }

    @Override
    public boolean isEnabled() { return true; }

    public record AccountView(Long id, String email, String role, String fullName, String studentId,
                              String department, Integer studyYear, String phone, Instant createdAt) {
    }
}
