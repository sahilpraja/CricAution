package com.dpl.service.impl;

import com.dpl.dto.treat.CastVoteRequest;
import com.dpl.dto.treat.TreatPollResponse;
import com.dpl.dto.treat.TreatVenueVoteResponse;
import com.dpl.entity.League;
import com.dpl.entity.TreatVenue;
import com.dpl.entity.TreatVote;
import com.dpl.entity.User;
import com.dpl.exception.ResourceNotFoundException;
import com.dpl.repository.LeagueRepository;
import com.dpl.repository.TreatVenueRepository;
import com.dpl.repository.TreatVoteRepository;
import com.dpl.repository.UserRepository;
import com.dpl.service.TreatPollService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TreatPollServiceImpl implements TreatPollService {

    private final TreatVenueRepository treatVenueRepository;
    private final TreatVoteRepository treatVoteRepository;
    private final LeagueRepository leagueRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public TreatPollResponse getTreatPoll(UUID leagueId, UUID currentUserId) {
        List<TreatVenue> venues = treatVenueRepository.findAll();
        List<TreatVote> votes = treatVoteRepository.findByLeagueId(leagueId);

        Optional<TreatVote> myVote = treatVoteRepository.findByLeagueIdAndUserId(leagueId, currentUserId);
        UUID userVotedVenueId = myVote.map(v -> v.getVenue().getId()).orElse(null);

        Map<UUID, List<String>> venueVotersMap = new HashMap<>();
        for (TreatVote v : votes) {
            venueVotersMap.computeIfAbsent(v.getVenue().getId(), k -> new ArrayList<>())
                    .add(v.getUser().getFullName());
        }

        List<TreatVenueVoteResponse> venueResponses = venues.stream()
                .map(venue -> {
                    List<String> voters = venueVotersMap.getOrDefault(venue.getId(), Collections.emptyList());
                    return TreatVenueVoteResponse.builder()
                            .id(venue.getId())
                            .name(venue.getName())
                            .category(venue.getCategory())
                            .description(venue.getDescription())
                            .icon(venue.getIcon())
                            .estimatedCostTier(venue.getEstimatedCostTier())
                            .votesCount(voters.size())
                            .userVotedForThis(userVotedVenueId != null && userVotedVenueId.equals(venue.getId()))
                            .voterNames(voters)
                            .build();
                })
                .sorted(Comparator.comparingInt(TreatVenueVoteResponse::getVotesCount).reversed())
                .collect(Collectors.toList());

        return TreatPollResponse.builder()
                .leagueId(leagueId)
                .totalVotes(votes.size())
                .userVotedVenueId(userVotedVenueId)
                .venues(venueResponses)
                .build();
    }

    @Override
    @Transactional
    public TreatPollResponse castVote(UUID leagueId, UUID currentUserId, CastVoteRequest request) {
        League league = leagueRepository.findById(leagueId)
                .orElseThrow(() -> new ResourceNotFoundException("League not found with ID: " + leagueId));

        User user = userRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + currentUserId));

        TreatVenue venue = treatVenueRepository.findById(request.getVenueId())
                .orElseThrow(() -> new ResourceNotFoundException("Treat venue not found with ID: " + request.getVenueId()));

        TreatVote vote = treatVoteRepository.findByLeagueIdAndUserId(leagueId, currentUserId)
                .orElseGet(() -> TreatVote.builder().league(league).user(user).build());

        vote.setVenue(venue);
        treatVoteRepository.save(vote);

        log.info("User {} voted for treat venue '{}' in league {}", user.getUsername(), venue.getName(), league.getName());
        return getTreatPoll(leagueId, currentUserId);
    }
}
