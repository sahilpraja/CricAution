package com.dpl.service;

import com.dpl.dto.treat.CastVoteRequest;
import com.dpl.dto.treat.TreatPollResponse;

import java.util.UUID;

public interface TreatPollService {
    TreatPollResponse getTreatPoll(UUID leagueId, UUID currentUserId);
    TreatPollResponse castVote(UUID leagueId, UUID currentUserId, CastVoteRequest request);
}
