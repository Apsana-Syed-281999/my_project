package com.chargeway.charging;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChargingSessionRepository extends JpaRepository<ChargingSession, Long> {
    List<ChargingSession> findByUserIdOrderByStartedAtDesc(Long userId);

    Optional<ChargingSession> findFirstByUserIdAndStatus(Long userId, String status);

    Optional<ChargingSession> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);
}
