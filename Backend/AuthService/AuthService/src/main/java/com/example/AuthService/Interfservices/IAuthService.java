package com.example.AuthService.Interfservices;

import com.example.AuthService.dto.*;
import com.example.AuthService.entities.User;
import com.example.AuthService.enumeration.Role;

import java.util.List;

public interface IAuthService {

    User register(UserRequest request);

    User createUser(UserRequest request);

    List<User> getAllUsers();

    User getUserById(Long id);

    User getMyProfile(String keycloakId);

    User updateUser(
            Long id,
            UserUpdateRequest request
    );

    User updateMyProfile(
            String keycloakId,
            UserUpdateRequest request
    );

    void deleteUser(Long id);

    User activateUser(Long id);

    User deactivateUser(Long id);

    User changeRole(Long id, Role role);

    List<User> getUsersByRole(Role role);

    List<User> getActiveUsers();

    List<User> getInactiveUsers();

    List<User> searchUsers(String motCle);

    UserStatisticsResponse getStatistics();

    void resetPassword(Long id);

    void logout(String keycloakId);
}