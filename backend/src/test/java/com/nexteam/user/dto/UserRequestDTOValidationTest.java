package com.nexteam.user.dto;

import com.nexteam.features.Users.User.dtos.UserRequestDTO;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertTrue;

class UserRequestDTOValidationTest {

    private static ValidatorFactory factory;
    private static Validator validator;

    @BeforeAll
    static void init() {
        factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @AfterAll
    static void close() {
        factory.close();
    }

    private static UserRequestDTO.UserRequestDTOBuilder valid() {
        return UserRequestDTO.builder()
                .firstname("Jean-Pierre")
                .lastname("D'Arcy")
                .password("Password123!");
    }

    @DisplayName("DTO valide : aucune violation")
    @Test
    void validDto() {
        assertTrue(validator.validate(valid().build()).isEmpty());
    }

    @DisplayName("Prénom vide ou absent refusé")
    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void blankFirstname(String firstname) {
        Set<ConstraintViolation<UserRequestDTO>> violations =
                validator.validate(valid().firstname(firstname).build());
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("firstname")));
    }

    @DisplayName("Nom avec caractères interdits refusé")
    @ParameterizedTest
    @ValueSource(strings = {"Dupont1", "Du@pont", "-Dupont", "Dupont."})
    void invalidLastname(String lastname) {
        Set<ConstraintViolation<UserRequestDTO>> violations =
                validator.validate(valid().lastname(lastname).build());
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("lastname")));
    }

    @DisplayName("Mot de passe trop court refusé")
    @Test
    void shortPassword() {
        Set<ConstraintViolation<UserRequestDTO>> violations =
                validator.validate(valid().password("court").build());
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("password")));
    }

    @DisplayName("Email invalide refusé")
    @Test
    void invalidEmail() {
        Set<ConstraintViolation<UserRequestDTO>> violations =
                validator.validate(valid().email("pas-un-email").build());
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("email")));
    }
}
