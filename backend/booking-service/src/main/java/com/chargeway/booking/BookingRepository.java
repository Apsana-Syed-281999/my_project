package com.chargeway.booking;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findByUserIdOrderByStartsAtDesc(Long userId);

    List<Booking> findByVehicleIdAndStatusIn(Long vehicleId, Collection<BookingStatus> statuses);

    Optional<Booking> findByIdAndUserId(Long id, Long userId);

    boolean existsByReference(String reference);
}
