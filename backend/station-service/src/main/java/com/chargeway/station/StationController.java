package com.chargeway.station;

import com.chargeway.common.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/stations")
public class StationController {
    private final StationRepository stations;

    public StationController(StationRepository stations) {
        this.stations = stations;
    }

    /** List stations. Optional filters: ?connector=CCS and ?q=search text */
    @GetMapping
    public List<Station> list(@RequestParam(required = false) String connector, @RequestParam(required = false) String q) {
        String text = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return stations.findAll().stream()
                .filter(s -> connector == null || connector.isBlank() || s.getConnectorType().equalsIgnoreCase(connector))
                .filter(s -> text.isEmpty()
                        || s.getName().toLowerCase(Locale.ROOT).contains(text)
                        || s.getAddress().toLowerCase(Locale.ROOT).contains(text)
                        || s.getCity().toLowerCase(Locale.ROOT).contains(text))
                .sorted(Comparator.comparing(Station::getName))
                .toList();
    }

    @GetMapping("/{id}")
    public Station get(@PathVariable Long id) {
        return stations.findById(id).orElseThrow(() -> ApiException.notFound("Station not found"));
    }

    /** Used by the booking service: change = -1 when a bay is booked, +1 when it is released. */
    @PatchMapping("/{id}/bays")
    public Station changeBays(@PathVariable Long id, @Valid @RequestBody BayChange request) {
        try {
            Station station = get(id);
            if (request.change() < 0 && station.getAvailableBays() + request.change() < 0) {
                throw ApiException.conflict("Sorry, all bays at " + station.getName() + " are taken right now");
            }
            station.changeAvailableBays(request.change());
            return stations.save(station);
        } catch (OptimisticLockingFailureException e) {
            throw ApiException.conflict("Someone just booked this station. Please try again.");
        }
    }

    public record BayChange(@Min(-5) @Max(5) int change) {
    }
}
