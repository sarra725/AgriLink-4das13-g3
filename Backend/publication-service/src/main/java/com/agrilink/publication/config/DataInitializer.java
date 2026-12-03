package com.agrilink.publication.config;

import com.agrilink.publication.entity.User;
import com.agrilink.publication.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    public static Long DEFAULT_USER_ID = 1L;

    private final UserRepository userRepository;

    @Override
    public void run(String... args) {
        User user = userRepository.findByUsername("agrilink_user")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("agrilink_user")
                        .email("user@agrilink.com")
                        .role(User.DEFAULT_ROLE)
                        .build()));
        DEFAULT_USER_ID = user.getId();
        log.info("Initialized default user id={} username={}", DEFAULT_USER_ID, user.getUsername());
    }
}
