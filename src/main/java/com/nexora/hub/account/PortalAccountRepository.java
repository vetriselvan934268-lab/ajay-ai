package com.nexora.hub.account;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PortalAccountRepository extends JpaRepository<PortalAccount, Long> {
    Optional<PortalAccount> findByEmailIgnoreCase(String email);
    boolean existsByStudentIdIgnoreCase(String studentId);
    List<PortalAccount> findAllByRoleOrderByCreatedAtDesc(String role);
}
